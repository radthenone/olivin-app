"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { Locale } from "@olivin/i18n";
import { ApiError } from "@olivin/api";
import { useSession } from "@olivin/features/auth";
import { useCart, useCartMutations } from "@olivin/features/cart";

import { CartContent } from "./cart-content";
import type { PromoFeedback } from "./promo-code-form";

interface LineError {
  itemId: string;
  message: string;
}

/**
 * Widok koszyka web (#550, spec `docs/design/550.md`).
 *
 * Obsługuje gościa (token koszyka w `localStorage`) i zalogowanego klienta.
 * Każda zmiana podmienia cały koszyk z odpowiedzi API, więc suma przelicza się
 * bez osobnego odczytu. Waluta przychodzi z `CartViewLoader`.
 *
 * Args:
 *     currency: Waluta cen koszyka wynikająca z kraju dostawy.
 */
export function CartView({ currency = "PLN" }: { currency?: "PLN" | "EUR" }) {
  const t = useTranslations("cart");
  const locale = useLocale() as Locale;
  const { isAuthenticated, isChecking } = useSession();

  const { cart, isLoading, isError, refetch } = useCart({
    isAuthenticated,
    isSessionReady: !isChecking,
    currency,
  });
  const {
    changeQuantity,
    removeItem,
    applyPromotion,
    isItemPending,
    isPromotionPending,
  } = useCartMutations({ isAuthenticated, currency });

  const [lineError, setLineError] = useState<LineError | null>(null);
  const [promoFeedback, setPromoFeedback] = useState<PromoFeedback | null>(
    null,
  );

  const handleChangeQuantity = async (itemId: string, quantity: number) => {
    setLineError(null);
    try {
      await changeQuantity({ itemId, quantity });
    } catch {
      setLineError({ itemId, message: t("quantityError") });
    }
  };

  const handleRemove = async (itemId: string) => {
    setLineError(null);
    try {
      await removeItem(itemId);
    } catch {
      setLineError({ itemId, message: t("removeError") });
    }
  };

  const handleApplyPromotion = async (code: string) => {
    setPromoFeedback(null);
    try {
      const updated = await applyPromotion(code);
      setPromoFeedback({
        kind: "applied",
        code: updated.promotionCode ?? code.trim().toUpperCase(),
      });
    } catch (error) {
      const isInvalid =
        error instanceof ApiError && error.response.status === 400;
      setPromoFeedback({ kind: isInvalid ? "invalid" : "error" });
    }
  };

  return (
    <>
      <header className="flex flex-col gap-1">
        <p className="text-xs uppercase tracking-widest text-muted-foreground">
          {t("eyebrow")}
        </p>
        <h1 className="font-display text-3xl font-medium italic text-foreground sm:text-4xl">
          {t("title")}
        </h1>
      </header>

      <CartContent
        cart={cart}
        isBusy={isItemPending}
        isError={isError}
        isLoading={isLoading}
        isPromotionPending={isPromotionPending}
        lineError={lineError}
        locale={locale}
        onApplyPromotion={handleApplyPromotion}
        onChangeQuantity={handleChangeQuantity}
        onRemove={handleRemove}
        onRetry={() => void refetch()}
        promoFeedback={promoFeedback}
      />
    </>
  );
}
