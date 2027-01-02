import { ActivityIndicator, ScrollView, View } from "react-native";
import { useRouter } from "expo-router";
import { useTranslations } from "use-intl";
import { flattenCategories } from "@olivin/features/catalog";
import { routes } from "@core/navigation/routes";
import { openFromSheet } from "@core/navigation/sheet-options";
import { useThemeRoles } from "@core/theme/use-theme-roles";
import { SheetHeader, SheetItem } from "@ui/layout/SheetHeader";
import { useCatalogCategories } from "../hooks/use-catalog-categories";
import { ProductErrorView } from "./ProductErrorView";

/**
 * Arkusz menu (#365, #498): całe drzewo kategorii jako płaska lista, rodzic
 * przed dziećmi, bez wcięć, a pod separatorem kolekcje i nowości.
 *
 * „Kolekcje” i „Nowości” prowadzą do całego katalogu, dopóki nie powstaną ich
 * ekrany (#583, #592).
 */
export function CategoryMenu() {
  const t = useTranslations("catalog");
  const router = useRouter();
  const roles = useThemeRoles();
  const { data, isPending, isError, error, refetch } = useCatalogCategories();

  return (
    <View className="flex-1 bg-background">
      <SheetHeader title={t("category.heading")} />
      <ScrollView contentContainerClassName="px-2 pb-7">
        {isPending ? <ActivityIndicator color={roles.highlight} /> : null}
        {isError && !data ? (
          <ProductErrorView error={error} onRetry={() => void refetch()} />
        ) : null}
        {flattenCategories(data ?? []).map((category) => (
          <SheetItem
            key={category.id}
            label={category.name}
            onPress={() =>
              openFromSheet(router, routes.categoryProducts(category.slug))
            }
          />
        ))}
        <View className="mx-3 my-2 border-t border-border" />
        <SheetItem
          label={t("collection.heading")}
          onPress={() => openFromSheet(router, routes.products)}
        />
        <SheetItem
          label={t("newArrivals.heading")}
          onPress={() => openFromSheet(router, routes.products)}
        />
      </ScrollView>
    </View>
  );
}
