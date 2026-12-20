import { Pressable, Text, View } from "react-native";
import { useTranslations } from "use-intl";
import type { Cart } from "@olivin/api/generated/apps/schemas";
import { isCartEmpty } from "@olivin/features/cart";
import type { SemanticRoles } from "@olivin/tokens";

import { CartButton } from "./CartButton";
import { CartLineRow } from "./CartLineRow";
import { CartSummary } from "./CartSummary";
import type { PromoFeedback } from "./PromoCodeForm";

const SKELETON_ROWS = 2;

/** Szkielet listy i karty podsumowania w trakcie ładowania. */
function CartSkeleton() {
  return (
    <View aria-busy className="gap-5">
      {Array.from({ length: SKELETON_ROWS }).map((_, index) => (
        <View
          className="flex-row gap-3.5 border-b border-border py-3.5"
          key={index}
        >
          <View className="h-[84px] w-[84px] rounded-lg bg-card" />
          <View className="flex-1 gap-2 pt-1">
            <View className="h-4 w-2/3 rounded bg-card" />
            <View className="h-3 w-1/3 rounded bg-card" />
          </View>
        </View>
      ))}
      <View className="h-64 rounded-lg bg-card" />
    </View>
  );
}

/** Stan pusty koszyka z powrotem do katalogu. */
function CartEmpty({ onContinueShopping }: { onContinueShopping: () => void }) {
  const t = useTranslations("cart");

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

export interface CartContentProps {
  /** Koszyk z API; `null` przed pierwszą odpowiedzią. */
  cart: Cart | null;
  isLoading: boolean;
  isError: boolean;
  /** Czy trwa zmiana ilości albo usunięcie pozycji. */
  isBusy: boolean;
  /** Czy trwa aktywacja kodu promocyjnego. */
  isPromotionPending: boolean;
  /** Błąd zmiany ilości albo usunięcia przypisany do jednej pozycji. */
  lineError: { itemId: string; message: string } | null;
  /** Role motywu przekazane z ekranu (kolory ikon i podpowiedzi). */
  roles: SemanticRoles;
  promoFeedback: PromoFeedback | null;
  onApplyPromotion: (code: string) => Promise<void>;
  onChangeQuantity: (itemId: string, quantity: number) => Promise<void>;
  onContinueShopping: () => void;
  onOpenProduct: (slug: string) => void;
  onRemove: (itemId: string) => Promise<void>;
  onRetry: () => void;
}

/**
 * Treść koszyka mobile: szkielet, błąd, stan pusty albo lista pozycji z kartą
 * podsumowania (#550, spec `docs/design/550.md`).
 *
 * Komponent nie wywołuje API ani hooków motywu; akcje i kolory przychodzą przez
 * propsy, więc stany ekranu da się sprawdzić bez mocków modułów.
 *
 * Args:
 *     cart: Koszyk z API albo `null`.
 *     isLoading: Czy koszyk się ładuje.
 *     isError: Czy odczyt koszyka się nie powiódł.
 *     isBusy: Czy trwa zmiana pozycji.
 *     isPromotionPending: Czy trwa aktywacja kodu.
 *     lineError: Błąd przypisany do pozycji.
 *     roles: Role motywu.
 *     promoFeedback: Wynik ostatniej aktywacji kodu.
 *     onApplyPromotion: Aktywacja kodu promocyjnego.
 *     onChangeQuantity: Zmiana liczby sztuk pozycji.
 *     onContinueShopping: Powrót w stosie.
 *     onOpenProduct: Otwarcie produktu.
 *     onRemove: Usunięcie pozycji.
 *     onRetry: Ponowne wczytanie koszyka po błędzie.
 */
export function CartContent({
  cart,
  isLoading,
  isError,
  isBusy,
  isPromotionPending,
  lineError,
  roles,
  promoFeedback,
  onApplyPromotion,
  onChangeQuantity,
  onContinueShopping,
  onOpenProduct,
  onRemove,
  onRetry,
}: CartContentProps) {
  const t = useTranslations("cart");

  if (isLoading) {
    return <CartSkeleton />;
  }

  if (isError) {
    return (
      <View className="items-start gap-3">
        <Text accessibilityRole="alert" className="text-sm text-destructive">
          {t("loadError")}
        </Text>
        <CartButton onPress={onRetry} variant="outline">
          {t("retry")}
        </CartButton>
      </View>
    );
  }

  if (cart === null || isCartEmpty(cart)) {
    return <CartEmpty onContinueShopping={onContinueShopping} />;
  }

  return (
    <View className="gap-5">
      <View className="border-t border-border">
        {cart.items.map((item) => (
          <CartLineRow
            error={lineError?.itemId === item.id ? lineError.message : null}
            isBusy={isBusy}
            item={item}
            key={item.id}
            onChangeQuantity={(quantity) => onChangeQuantity(item.id, quantity)}
            onOpenProduct={onOpenProduct}
            onRemove={() => onRemove(item.id)}
          />
        ))}
      </View>
      <CartSummary
        cart={cart}
        isPromotionPending={isPromotionPending}
        onApplyPromotion={onApplyPromotion}
        onContinueShopping={onContinueShopping}
        promoFeedback={promoFeedback}
        roles={roles}
      />
    </View>
  );
}
