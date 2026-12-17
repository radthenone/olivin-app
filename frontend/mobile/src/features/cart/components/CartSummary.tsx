import { Pressable, Text, View } from "react-native";
import { useLocale, useTranslations } from "use-intl";
import type { Cart } from "@olivin/api/generated/apps/schemas";
import { formatMoney } from "@olivin/money";
import type { SemanticRoles } from "@olivin/tokens";
import { hasCartCouponAmount, hasCartDiscount } from "@olivin/features/cart";
import { cn } from "@core/styles/cn";

import { CartButton } from "./CartButton";
import { PromoCodeForm, type PromoFeedback } from "./PromoCodeForm";

type RowTone = "default" | "highlight" | "muted";

const ROW_TONE_CLASS: Record<RowTone, string> = {
  default: "text-foreground",
  highlight: "text-highlight",
  muted: "text-muted-foreground",
};

/** Wiersz kwoty w podsumowaniu: etykieta po lewej, wartość po prawej. */
function SummaryRow({
  label,
  value,
  tone = "default",
}: {
  label: string;
  value: string;
  tone?: RowTone;
}) {
  return (
    <View className="flex-row items-baseline justify-between gap-2">
      <Text className={cn("text-sm", ROW_TONE_CLASS[tone])}>{label}</Text>
      <Text className={cn("text-sm", ROW_TONE_CLASS[tone])}>{value}</Text>
    </View>
  );
}

export interface CartSummaryProps {
  /** Koszyk z odpowiedzi API; kwoty są już po rabatach. */
  cart: Cart;
  /** Czy trwa aktywacja kodu promocyjnego. */
  isPromotionPending: boolean;
  /** Wynik ostatniej aktywacji kodu. */
  promoFeedback: PromoFeedback | null;
  /** Role motywu dla pola kodu promocyjnego. */
  roles: SemanticRoles;
  onApplyPromotion: (code: string) => Promise<void>;
  /** Powrót do poprzedniego ekranu w stosie. */
  onContinueShopping: () => void;
}

/**
 * Karta podsumowania koszyka mobile (#550, spec `docs/design/550.md`).
 *
 * Wiersze „Rabat” i „Kupon” są widoczne tylko przy kwocie większej od zera.
 * „Przejdź do kasy” jest nieaktywne z podpisem „Wkrótce” do czasu #158.
 *
 * Args:
 *     cart: Koszyk z odpowiedzi API.
 *     isPromotionPending: Czy trwa aktywacja kodu.
 *     promoFeedback: Wynik ostatniej aktywacji kodu.
 *     roles: Role motywu.
 *     onApplyPromotion: Aktywacja kodu promocyjnego.
 *     onContinueShopping: Powrót w stosie.
 */
export function CartSummary({
  cart,
  isPromotionPending,
  promoFeedback,
  roles,
  onApplyPromotion,
  onContinueShopping,
}: CartSummaryProps) {
  const t = useTranslations("cart");
  const locale = useLocale();
  const discountLabel = cart.promotionCode
    ? `${t("discount")} ${cart.promotionCode}`
    : t("discount");
  const couponLabel = cart.couponCode
    ? `${t("coupon")} ${cart.couponCode}`
    : t("coupon");

  return (
    <View className="gap-3 rounded-lg border border-border bg-card/70 p-5">
      <SummaryRow
        label={t("items")}
        value={formatMoney(cart.subtotal, locale)}
      />
      {hasCartDiscount(cart) ? (
        <SummaryRow
          label={discountLabel}
          tone="highlight"
          value={`−${formatMoney(cart.discountAmount, locale)}`}
        />
      ) : null}
      {hasCartCouponAmount(cart) ? (
        <SummaryRow
          label={couponLabel}
          tone="highlight"
          value={`−${formatMoney(cart.couponAmount, locale)}`}
        />
      ) : null}
      <SummaryRow
        label={t("shipping")}
        tone="muted"
        value={t("shippingNote")}
      />

      <PromoCodeForm
        feedback={promoFeedback}
        isPending={isPromotionPending}
        onApply={onApplyPromotion}
        roles={roles}
      />

      <View className="h-px bg-border" />

      <View className="flex-row items-baseline justify-between gap-2">
        <Text className="text-base font-medium text-foreground">
          {t("total")}
        </Text>
        <Text className="font-display text-2xl italic text-foreground">
          {formatMoney(cart.total, locale)}
        </Text>
      </View>

      <View className="gap-2">
        <CartButton className="w-full" disabled>
          {t("checkout")}
        </CartButton>
        <Text className="text-center text-xs text-muted-foreground">
          {t("checkoutSoon")}
        </Text>
      </View>

      <Pressable
        accessibilityRole="link"
        className="items-center"
        onPress={onContinueShopping}
      >
        <Text className="text-sm text-highlight underline">
          {t("continueShopping")}
        </Text>
      </Pressable>
    </View>
  );
}
