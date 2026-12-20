import { Image, Pressable, Text, View } from "react-native";
import { useLocale, useTranslations } from "use-intl";
import type { CartItem } from "@olivin/api/generated/apps/schemas";
import { formatMoney } from "@olivin/money";
import {
  canDecreaseCartQuantity,
  canIncreaseCartQuantity,
  formatCartVariantSpec,
} from "@olivin/features/cart";
import { cn } from "@core/styles/cn";

export interface CartLineRowProps {
  /** Pozycja koszyka z API. */
  item: CartItem;
  /** Czy trwa zmiana koszyka; blokuje sterowanie wszystkimi pozycjami. */
  isBusy: boolean;
  /** Komunikat błędu tej pozycji albo `null`. */
  error: string | null;
  /** Otwiera ekran szczegółów produktu. */
  onOpenProduct: (slug: string) => void;
  onChangeQuantity: (quantity: number) => Promise<void>;
  onRemove: () => Promise<void>;
}

const STEPPER_BUTTON_CLASS = "h-9 w-9 items-center justify-center";

/**
 * Wiersz pozycji koszyka mobile (#550, spec `docs/design/550.md`, wiersz koszyka).
 *
 * Miniatura 84 px prowadzi do produktu, pod nazwą stoi wariant, para i grawer.
 * Stepper ilości ma przyciski 36 px z `accessibilityLabel`, „Usuń” to przycisk
 * 44 px z pełną etykietą dla czytników ekranu.
 *
 * Args:
 *     item: Pozycja koszyka z API.
 *     isBusy: Czy trwa zmiana koszyka.
 *     error: Komunikat błędu tej pozycji.
 *     onOpenProduct: Otwarcie szczegółów produktu.
 *     onChangeQuantity: Zmiana liczby sztuk (1–5).
 *     onRemove: Usunięcie pozycji.
 */
export function CartLineRow({
  item,
  isBusy,
  error,
  onOpenProduct,
  onChangeQuantity,
  onRemove,
}: CartLineRowProps) {
  const t = useTranslations("cart");
  const tCatalog = useTranslations("catalog");
  const locale = useLocale();
  const { variant } = item;
  const specLabel = formatCartVariantSpec(
    tCatalog(`metalColor.${variant.metalColor}`),
    variant,
  );
  const canDecrease = !isBusy && canDecreaseCartQuantity(item.quantity);
  const canIncrease = !isBusy && canIncreaseCartQuantity(item.quantity);

  return (
    <View className="flex-row gap-3.5 border-b border-border py-3.5">
      <Pressable
        accessibilityLabel={variant.productName}
        accessibilityRole="link"
        className="h-[84px] w-[84px] overflow-hidden rounded-lg border border-border bg-card"
        onPress={() => onOpenProduct(variant.productSlug)}
      >
        {variant.thumbnailUrl ? (
          <Image
            accessible={false}
            className="h-full w-full"
            importantForAccessibility="no-hide-descendants"
            resizeMode="cover"
            source={{ uri: variant.thumbnailUrl }}
          />
        ) : null}
      </Pressable>

      <View className="flex-1 gap-1">
        <View className="flex-row items-start justify-between gap-2">
          <Pressable
            accessibilityRole="link"
            className="flex-1"
            onPress={() => onOpenProduct(variant.productSlug)}
          >
            <Text className="text-sm text-foreground">
              {variant.productName}
            </Text>
          </Pressable>
          <Text className="text-sm text-foreground">
            {formatMoney(item.lineTotal, locale)}
          </Text>
        </View>
        {specLabel ? (
          <Text className="text-xs text-muted-foreground">{specLabel}</Text>
        ) : null}
        {item.isPair ? (
          <Text className="text-xs text-muted-foreground">{t("pair")}</Text>
        ) : null}
        {item.engravingText ? (
          <Text className="text-xs text-muted-foreground">
            {t("engraving", { text: item.engravingText })}
          </Text>
        ) : null}

        <View className="flex-row items-center justify-between gap-2 pt-2">
          <View className="flex-row items-center rounded-md border border-input">
            <Pressable
              accessibilityLabel={t("decreaseQuantity")}
              accessibilityRole="button"
              accessibilityState={{ disabled: !canDecrease }}
              className={cn(STEPPER_BUTTON_CLASS, !canDecrease && "opacity-50")}
              disabled={!canDecrease}
              onPress={() => void onChangeQuantity(item.quantity - 1)}
            >
              <Text className="text-base text-foreground">−</Text>
            </Pressable>
            <Text
              accessibilityLiveRegion="polite"
              className="w-6 text-center text-sm text-foreground"
            >
              {item.quantity}
            </Text>
            <Pressable
              accessibilityLabel={t("increaseQuantity")}
              accessibilityRole="button"
              accessibilityState={{ disabled: !canIncrease }}
              className={cn(STEPPER_BUTTON_CLASS, !canIncrease && "opacity-50")}
              disabled={!canIncrease}
              onPress={() => void onChangeQuantity(item.quantity + 1)}
            >
              <Text className="text-base text-foreground">+</Text>
            </Pressable>
          </View>

          <Pressable
            accessibilityLabel={t("remove")}
            accessibilityRole="button"
            accessibilityState={{ disabled: isBusy }}
            className="h-11 items-center justify-center px-2"
            disabled={isBusy}
            onPress={() => void onRemove()}
          >
            <Text className="text-sm text-muted-foreground underline">
              {t("removeShort")}
            </Text>
          </Pressable>
        </View>

        {error ? (
          <Text accessibilityRole="alert" className="text-sm text-destructive">
            {error}
          </Text>
        ) : null}
      </View>
    </View>
  );
}
