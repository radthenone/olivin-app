"use client";

import Link from "next/link";
import type { Route } from "next";
import { useTranslations } from "next-intl";
import type { Locale } from "@olivin/i18n";
import type { Cart } from "@olivin/api/generated/apps/schemas";
import { formatMoney } from "@olivin/money";
import { hasCartCouponAmount, hasCartDiscount } from "@olivin/features/cart";

import { Button } from "@/components/ui/button";

import { PromoCodeForm, type PromoFeedback } from "./promo-code-form";

export interface CartSummaryProps {
  /** Koszyk z odpowiedzi API; kwoty są już po rabatach. */
  cart: Cart;
  locale: Locale;
  /** Czy trwa aktywacja kodu promocyjnego. */
  isPromotionPending: boolean;
  /** Wynik ostatniej aktywacji kodu. */
  promoFeedback: PromoFeedback | null;
  onApplyPromotion: (code: string) => Promise<void>;
}

/**
 * Karta podsumowania koszyka web (#550, spec `docs/design/550.md`).
 *
 * Wiersze „Rabat” i „Kupon” są widoczne tylko przy kwocie większej od zera.
 * „Przejdź do kasy” jest nieaktywny z podpisem „Wkrótce” do czasu #158.
 *
 * Args:
 *     cart: Koszyk z odpowiedzi API.
 *     locale: Język formatowania kwot i adresów.
 *     isPromotionPending: Czy trwa aktywacja kodu.
 *     promoFeedback: Wynik ostatniej aktywacji kodu.
 *     onApplyPromotion: Callback aktywacji kodu promocyjnego.
 */
export function CartSummary({
  cart,
  locale,
  isPromotionPending,
  promoFeedback,
  onApplyPromotion,
}: CartSummaryProps) {
  const t = useTranslations("cart");
  const discountLabel = cart.promotionCode
    ? `${t("discount")} ${cart.promotionCode}`
    : t("discount");
  const couponLabel = cart.couponCode
    ? `${t("coupon")} ${cart.couponCode}`
    : t("coupon");

  return (
    <section className="flex flex-col gap-3 rounded-lg border border-border bg-card/70 p-5 lg:w-88 lg:shrink-0">
      <div className="flex items-baseline justify-between gap-2 text-sm text-foreground">
        <span>{t("items")}</span>
        <span>{formatMoney(cart.subtotal, locale)}</span>
      </div>
      {hasCartDiscount(cart) ? (
        <div className="flex items-baseline justify-between gap-2 text-sm text-highlight">
          <span>{discountLabel}</span>
          <span>−{formatMoney(cart.discountAmount, locale)}</span>
        </div>
      ) : null}
      {hasCartCouponAmount(cart) ? (
        <div className="flex items-baseline justify-between gap-2 text-sm text-highlight">
          <span>{couponLabel}</span>
          <span>−{formatMoney(cart.couponAmount, locale)}</span>
        </div>
      ) : null}
      <div className="flex items-baseline justify-between gap-2 text-sm text-muted-foreground">
        <span>{t("shipping")}</span>
        <span>{t("shippingNote")}</span>
      </div>

      <PromoCodeForm
        feedback={promoFeedback}
        isPending={isPromotionPending}
        onApply={onApplyPromotion}
      />

      <hr className="border-border" />

      <div className="flex items-baseline justify-between gap-2">
        <span className="text-base font-medium text-foreground">
          {t("total")}
        </span>
        <span className="font-display text-2xl italic text-foreground">
          {formatMoney(cart.total, locale)}
        </span>
      </div>

      <div className="flex flex-col gap-2">
        <Button className="h-12 w-full" disabled type="button">
          {t("checkout")}
        </Button>
        <p className="text-center text-xs text-muted-foreground">
          {t("checkoutSoon")}
        </p>
      </div>

      <Link
        className="self-center text-sm text-highlight underline underline-offset-3 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ring"
        href={`/${locale}/products` as Route}
      >
        {t("continueShopping")}
      </Link>
    </section>
  );
}
