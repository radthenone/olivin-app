import { useState } from "react";
import { Image, Pressable, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useLocale, useTranslations } from "use-intl";
import { formatMoney } from "@olivin/money";
import {
  getPrimaryVariantImage,
  resolveFavoriteCartAction,
  type FavoriteCardItem,
} from "@olivin/features/favorites";
import { cn } from "@core/styles/cn";
import { useThemeRoles } from "@core/theme/use-theme-roles";
import {
  buttonTextVariants,
  buttonVariants,
} from "@ui/primitives/Button/button.variants";

export interface FavoriteCardProps {
  /** Dane produktu z `GET /favorites/`. */
  item: FavoriteCardItem;
  /** Otwiera ekran szczegółów produktu. */
  onOpenProduct: (slug: string) => void;
  /** Usuwa produkt z ulubionych po slugu. */
  onRemove: (slug: string) => Promise<void>;
  /** Dodaje wariant do koszyka (gdy `variantCount === 1`). */
  onAddToCart: (variantId: string) => Promise<unknown>;
  /** Komunikat błędu usunięcia z ulubionych przypisany do tej karty. */
  removeError?: string | null;
}

/**
 * Karta produktu na ekranie ulubionych mobile (#551, spec `docs/design/551.md`).
 *
 * Prezentuje kwadratowe zdjęcie 1:1, przycisk usunięcia 44 × 44 px w prawym
 * górnym rogu, nazwę, cenę najtańszego wariantu oraz przycisk „Do koszyka”.
 */
export function FavoriteCard({
  item,
  onOpenProduct,
  onRemove,
  onAddToCart,
  removeError,
}: FavoriteCardProps) {
  const t = useTranslations("favorites");
  const locale = useLocale();
  const roles = useThemeRoles();
  const [cartFeedback, setCartFeedback] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);
  const [isAdding, setIsAdding] = useState(false);

  const primary = getPrimaryVariantImage(item.cheapestVariant);
  const formattedPrice = item.cheapestVariant?.price
    ? formatMoney(item.cheapestVariant.price, locale)
    : null;
  const cartAction = resolveFavoriteCartAction(item);
  const isCartDisabled = cartAction === "unavailable" || isAdding;

  const handleRemove = () => {
    void onRemove(item.slug).catch(() => {
      // Błąd usunięcia jest sygnalizowany przez `removeError` z rodzica.
    });
  };

  const handleCartPress = async () => {
    if (cartAction === "select_variant") {
      onOpenProduct(item.slug);
      return;
    }

    if (cartAction !== "add" || !item.cheapestVariant || isAdding) {
      return;
    }

    setCartFeedback(null);
    setIsAdding(true);
    try {
      await onAddToCart(item.cheapestVariant.id);
      setCartFeedback({ kind: "success", text: t("addedToCart") });
    } catch {
      setCartFeedback({ kind: "error", text: t("addToCartError") });
    } finally {
      setIsAdding(false);
    }
  };

  return (
    <View className="flex-1 gap-2">
      <View className="relative aspect-square w-full overflow-hidden rounded-lg border border-border bg-card">
        <Pressable
          accessibilityLabel={item.name}
          accessibilityRole="link"
          className="h-full w-full"
          onPress={() => onOpenProduct(item.slug)}
        >
          {primary ? (
            <Image
              accessibilityLabel={primary.image.altText || item.name}
              accessible
              className="h-full w-full"
              resizeMode="cover"
              source={{ uri: primary.url }}
            />
          ) : null}
        </Pressable>
        <Pressable
          accessibilityLabel={t("remove")}
          accessibilityRole="button"
          accessibilityState={{ selected: true }}
          className="absolute top-1.5 right-1.5 h-11 w-11 items-center justify-center rounded-full bg-background/60"
          onPress={handleRemove}
        >
          <Ionicons color={roles.highlight} name="heart" size={20} />
        </Pressable>
      </View>

      <Pressable
        accessibilityRole="link"
        className="gap-0.5"
        onPress={() => onOpenProduct(item.slug)}
      >
        <Text className="text-sm text-foreground" numberOfLines={2}>
          {item.name}
        </Text>
        {formattedPrice ? (
          <Text className="text-sm text-muted-foreground">
            {formattedPrice}
          </Text>
        ) : null}
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: isCartDisabled }}
        className={cn(
          buttonVariants({ variant: "outline", disabled: isCartDisabled }),
          "h-10 w-full flex-row gap-2",
        )}
        disabled={isCartDisabled}
        onPress={handleCartPress}
      >
        <Ionicons color={roles.foreground} name="bag-outline" size={16} />
        <Text
          className={cn(
            buttonTextVariants({ variant: "outline" }),
            "text-sm font-medium",
          )}
        >
          {t("addToCart")}
        </Text>
      </Pressable>

      {cartFeedback ? (
        <Text
          className={
            cartFeedback.kind === "error"
              ? "text-sm text-destructive"
              : "text-sm text-highlight"
          }
        >
          {cartFeedback.text}
        </Text>
      ) : null}

      {removeError ? (
        <Text className="text-sm text-destructive">{removeError}</Text>
      ) : null}
    </View>
  );
}
