import { Pressable, ScrollView, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useRouter } from "expo-router";
import { useTranslations } from "use-intl";
import {
  useAddFavoriteToCart,
  useFavorites,
  useRemoveFavorite,
  type FavoriteCardItem,
} from "@olivin/features/favorites";
import { useAuthContext } from "@core/auth/auth.provider";
import { routes } from "@core/navigation/routes";
import { useThemeRoles } from "@core/theme/use-theme-roles";
import { useDeliveryCountry } from "@features/delivery-country/use-delivery-country";
import { Button } from "@ui/primitives/Button";

import { FavoriteCard } from "./FavoriteCard";

/** Dzieli listę kart na wiersze po 2 kolumny dla stabilnego układu mobile. */
function chunkPairs(items: readonly FavoriteCardItem[]): FavoriteCardItem[][] {
  const rows: FavoriteCardItem[][] = [];
  for (let i = 0; i < items.length; i += 2) {
    rows.push(items.slice(i, i + 2));
  }
  return rows;
}

/** Szkielet pierwszego wiersza siatki 2-kolumnowej podczas ładowania. */
function FavoritesSkeleton() {
  return (
    <View className="flex-row gap-3">
      {[0, 1].map((index) => (
        <View className="flex-1 gap-2" key={index}>
          <View className="aspect-square w-full rounded-lg bg-card" />
          <View className="h-4 w-3/4 rounded bg-card" />
          <View className="h-4 w-1/3 rounded bg-card" />
        </View>
      ))}
    </View>
  );
}

interface FavoritesBodyProps {
  items: FavoriteCardItem[];
  isLoading: boolean;
  isError: boolean;
  removeErrorSlug: string | null;
  onRetry: () => void;
  onContinueShopping: () => void;
  onOpenProduct: (slug: string) => void;
  onRemove: (slug: string) => Promise<void>;
  onAddToCart: (variantId: string) => Promise<unknown>;
}

/** Treść listy ulubionych mobile z wczesnymi powrotami dla stanów. */
function FavoritesBody({
  items,
  isLoading,
  isError,
  removeErrorSlug,
  onRetry,
  onContinueShopping,
  onOpenProduct,
  onRemove,
  onAddToCart,
}: FavoritesBodyProps) {
  const t = useTranslations("favorites");

  if (isLoading) {
    return <FavoritesSkeleton />;
  }

  if (isError) {
    return (
      <View className="items-start gap-3">
        <Text className="text-sm text-destructive">{t("loadError")}</Text>
        <Button onPress={onRetry} variant="outline">
          {t("retry")}
        </Button>
      </View>
    );
  }

  if (items.length === 0) {
    return (
      <View className="items-start gap-2">
        <Text className="text-sm text-muted-foreground">{t("empty")}</Text>
        <Pressable accessibilityRole="link" onPress={onContinueShopping}>
          <Text className="text-sm text-highlight underline">
            {t("continueShopping")}
          </Text>
        </Pressable>
      </View>
    );
  }

  const rows = chunkPairs(items);

  return (
    <View className="gap-4">
      {rows.map((pair) => (
        <View className="flex-row gap-3" key={pair[0].slug}>
          {pair.map((item) => (
            <FavoriteCard
              item={item}
              key={item.slug}
              onAddToCart={onAddToCart}
              onOpenProduct={onOpenProduct}
              onRemove={onRemove}
              removeError={
                removeErrorSlug === item.slug ? t("removeError") : null
              }
            />
          ))}
          {pair.length === 1 ? <View className="flex-1" /> : null}
        </View>
      ))}
    </View>
  );
}

/**
 * Ekran ulubionych mobile (#551, spec `docs/design/551.md`).
 *
 * Dostępny wyłącznie dla zalogowanego użytkownika (ADR 0042). Prezentuje
 * nagłówek panelu z przyciskiem powrotu, siatkę 2-kolumnową kart lub stan pusty.
 */
export function FavoritesScreen() {
  const t = useTranslations("favorites");
  const router = useRouter();
  const roles = useThemeRoles();
  const { isAuthenticated, isChecking } = useAuthContext();
  const { currency } = useDeliveryCountry();

  const { items, isLoading, isError, refetch } = useFavorites({
    isAuthenticated,
    isSessionReady: !isChecking,
    currency,
  });
  const { removeFavorite, removeErrorSlug } = useRemoveFavorite({
    isAuthenticated,
    currency,
  });
  const { addToCart } = useAddFavoriteToCart({ isAuthenticated });

  return (
    <View className="flex-1 bg-background">
      <ScrollView
        contentContainerClassName="gap-5 p-5"
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-row items-start justify-between gap-4">
          <View className="flex-1 gap-1">
            <Text className="text-xs uppercase tracking-widest text-muted-foreground">
              {t("eyebrow")}
            </Text>
            <Text className="font-display text-3xl italic text-foreground">
              {t("title")}
            </Text>
          </View>
          <Pressable
            accessibilityLabel={t("back")}
            accessibilityRole="button"
            className="h-11 w-11 items-center justify-center rounded-md border border-border"
            onPress={() => router.back()}
          >
            <Ionicons color={roles.foreground} name="close" size={20} />
          </Pressable>
        </View>

        <FavoritesBody
          isError={isError}
          isLoading={isLoading}
          items={items}
          onAddToCart={addToCart}
          onContinueShopping={() => router.back()}
          onOpenProduct={(slug) =>
            router.push(routes.productDetail(slug) as never)
          }
          onRemove={removeFavorite}
          onRetry={() => void refetch()}
          removeErrorSlug={removeErrorSlug}
        />
      </ScrollView>
    </View>
  );
}
