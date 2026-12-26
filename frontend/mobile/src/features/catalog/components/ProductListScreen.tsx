import { useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  Text,
  View,
} from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useTranslations } from "use-intl";
import { useRouter } from "expo-router";
import type { ProductList } from "@olivin/api/generated/apps/schemas";
import {
  findCategoryPath,
  getCategoryDimensionOptions,
  toProductsListParams,
  type CatalogFilterState,
} from "@olivin/features/catalog";
import { routes } from "@core/navigation/routes";
import { useThemeRoles } from "@core/theme/use-theme-roles";
import { DeliveryCountrySwitch } from "@features/delivery-country/DeliveryCountrySwitch";
import { useDeliveryCountry } from "@features/delivery-country/use-delivery-country";
import { useCatalogCategories } from "../hooks/use-catalog-categories";
import { useCatalogFilters } from "../hooks/use-catalog-filters";
import { useCatalogProductsInfinite } from "../hooks/use-catalog-products";
import { CatalogControls } from "./CatalogControls";
import { CategoryNotFound } from "./CategoryNotFound";
import { FilterSheet } from "./FilterSheet";
import { ProductErrorView } from "./ProductErrorView";
import { ProductListSkeleton } from "./ProductListSkeleton";
import { ProductTile } from "./ProductTile";

export interface ProductListScreenProps {
  /** Slug kategorii; bez niego lista pokazuje wszystkie produkty. */
  category?: string;
  /** Filtry z parametrów trasy. */
  initialFilters?: CatalogFilterState;
}

/**
 * Lista produktów: cały katalog albo jedna kategoria, z filtrami, wyszukiwaniem
 * i sortowaniem (#365, spec `docs/design/365.md`).
 *
 * Args:
 *     category: Slug kategorii z trasy.
 *     initialFilters: Filtry, od których ekran zaczyna.
 */
export function ProductListScreen({
  category,
  initialFilters = {},
}: ProductListScreenProps) {
  const t = useTranslations("catalog");
  const router = useRouter();
  const roles = useThemeRoles();
  const { currency } = useDeliveryCountry();
  const listRef = useRef<FlatList<ProductList | null>>(null);
  const [isFilterSheetOpen, setIsFilterSheetOpen] = useState(false);

  const {
    filters,
    selectedCount,
    isNarrowed,
    changeFilters,
    clearFilters,
    clearFiltersAndSearch,
  } = useCatalogFilters(initialFilters, () =>
    listRef.current?.scrollToOffset({ offset: 0, animated: false }),
  );

  const categories = useCatalogCategories();
  // Numer strony należy do nieskończonej listy, nie do klucza zapytania.
  const productsQuery = useCatalogProductsInfinite(
    toProductsListParams({ ...filters, page: undefined }, { category }),
  );
  const { data, hasNextPage, isFetchingNextPage } = productsQuery;

  const categoryPath =
    category && categories.data
      ? findCategoryPath(categories.data, category)
      : [];
  if (category && categories.data && categoryPath.length === 0) {
    return <CategoryNotFound />;
  }

  const isCategoryFailed =
    category !== undefined && categories.isError && !categories.data;
  const products = isCategoryFailed
    ? []
    : (data?.pages.flatMap((page) => page?.results ?? []) ?? []);
  // Puste pole domyka ostatni wiersz: samotny kafelek rozciągnąłby się na 2 kolumny.
  const cells = products.length % 2 === 1 ? [...products, null] : products;

  const retry = () => {
    if (isCategoryFailed) void categories.refetch();
    if (productsQuery.isError) void productsQuery.refetch();
  };

  const renderEmpty = () => {
    if (isCategoryFailed || productsQuery.isError) {
      return (
        <ProductErrorView
          error={isCategoryFailed ? categories.error : productsQuery.error}
          onRetry={retry}
        />
      );
    }
    if (productsQuery.isLoading) return <ProductListSkeleton count={6} />;
    if (!isNarrowed) {
      return (
        <Text className="text-sm text-muted-foreground" role="status">
          {t("list.empty")}
        </Text>
      );
    }
    return (
      <View className="items-start">
        <Text className="text-sm text-muted-foreground" role="status">
          {t("list.noFilterMatches")}
        </Text>
        <Pressable
          accessibilityRole="button"
          className="h-11 justify-center"
          onPress={clearFiltersAndSearch}
          testID="catalog-clear-filters"
        >
          <Text className="text-sm text-highlight underline">
            {t("list.clearFilters")}
          </Text>
        </Pressable>
      </View>
    );
  };

  return (
    <View className="flex-1 bg-background">
      <FlatList
        ref={listRef}
        columnWrapperClassName="gap-x-3"
        contentContainerClassName="gap-4 p-4"
        data={cells}
        keyboardShouldPersistTaps="handled"
        keyExtractor={(item) => item?.id ?? "empty-cell"}
        ListEmptyComponent={renderEmpty()}
        ListFooterComponent={
          isFetchingNextPage ? (
            <View className="py-4">
              <ActivityIndicator color={roles.highlight} />
            </View>
          ) : null
        }
        ListHeaderComponent={
          <View className="gap-3">
            <View className="flex-row items-start justify-between gap-3">
              <CatalogHeading
                categoryName={categoryPath.at(-1)?.name}
                hasCategory={category !== undefined}
                isFailed={isCategoryFailed}
              />
              <Pressable
                accessibilityLabel={t("category.openMenu")}
                accessibilityRole="button"
                className="size-11 items-center justify-center rounded-full border border-input bg-background/65"
                onPress={() => router.push(routes.menu as never)}
              >
                <Ionicons color={roles.foreground} name="menu" size={20} />
              </Pressable>
            </View>
            <DeliveryCountrySwitch />
            <CatalogControls
              currency={currency}
              filters={filters}
              onChange={changeFilters}
              onClearFilters={clearFilters}
              onOpenFilters={() => setIsFilterSheetOpen(true)}
              selectedCount={selectedCount}
            />
          </View>
        }
        numColumns={2}
        onEndReached={() => {
          if (hasNextPage && !isFetchingNextPage) {
            void productsQuery.fetchNextPage();
          }
        }}
        onEndReachedThreshold={0.5}
        refreshControl={
          <RefreshControl
            onRefresh={() => void productsQuery.refetch()}
            refreshing={productsQuery.isRefetching}
            tintColor={roles.highlight}
          />
        }
        renderItem={({ item }) =>
          item ? (
            <ProductTile
              onPress={() =>
                router.push(routes.productDetail(item.slug) as never)
              }
              product={item}
            />
          ) : (
            <View className="flex-1" />
          )
        }
      />
      <FilterSheet
        currency={currency}
        dimensions={getCategoryDimensionOptions(
          categoryPath.map(({ slug }) => slug),
        )}
        filters={filters}
        onApply={changeFilters}
        onOpenChange={setIsFilterSheetOpen}
        open={isFilterSheetOpen}
      />
    </View>
  );
}

/** Tytuł listy; nazwa kategorii czeka na drzewo w miejscu szkieletu. */
function CatalogHeading({
  hasCategory,
  categoryName,
  isFailed,
}: {
  hasCategory: boolean;
  categoryName: string | undefined;
  isFailed: boolean;
}) {
  const t = useTranslations("catalog");
  const title = hasCategory ? categoryName : t("list.allProducts");

  return (
    <View className="flex-1">
      {hasCategory ? (
        <Text className="text-xs uppercase tracking-widest text-muted-foreground">
          {t("category.eyebrow")}
        </Text>
      ) : null}
      {title ? (
        <Text
          accessibilityRole="header"
          className="font-display text-3xl italic text-foreground"
        >
          {title}
        </Text>
      ) : isFailed ? null : (
        <View className="h-9 w-1/2 rounded-sm bg-muted" />
      )}
    </View>
  );
}
