"use client";

import Link from "next/link";
import type { Route } from "next";
import { useTranslations } from "next-intl";
import type { Locale } from "@olivin/i18n";
import type { Cart } from "@olivin/api/generated/apps/schemas";
import { isCartEmpty } from "@olivin/features/cart";

import { Button } from "@/components/ui/button";

import { CartLine } from "./cart-line";
import { CartSkeleton } from "./cart-skeleton";
import { CartSummary } from "./cart-summary";
import type { PromoFeedback } from "./promo-code-form";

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
  locale: Locale;
  promoFeedback: PromoFeedback | null;
  onApplyPromotion: (code: string) => Promise<void>;
  onChangeQuantity: (itemId: string, quantity: number) => Promise<void>;
  onRemove: (itemId: string) => Promise<void>;
  onRetry: () => void;
}

/** Stan pusty koszyka z linkiem do katalogu. */
function CartEmpty({ locale }: { locale: Locale }) {
  const t = useTranslations("cart");

  return (
    <div className="flex flex-col items-start gap-2">
      <p className="text-sm text-muted-foreground">{t("empty")}</p>
      <Link
        className="text-sm text-highlight underline underline-offset-3 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ring"
        href={`/${locale}/products` as Route}
      >
        {t("continueShopping")}
      </Link>
    </div>
  );
}

/**
 * Treść koszyka web: szkielet, błąd, stan pusty albo lista pozycji z kartą
 * podsumowania (#550, spec `docs/design/550.md`).
 *
 * Komponent nie wywołuje API; wszystkie akcje przychodzą przez propsy, więc
 * stany widoku da się sprawdzić bez mocków modułów.
 *
 * Args:
 *     cart: Koszyk z API albo `null`.
 *     isLoading: Czy koszyk się ładuje.
 *     isError: Czy odczyt koszyka się nie powiódł.
 *     isBusy: Czy trwa zmiana pozycji.
 *     isPromotionPending: Czy trwa aktywacja kodu.
 *     lineError: Błąd przypisany do pozycji.
 *     locale: Język interfejsu.
 *     promoFeedback: Wynik ostatniej aktywacji kodu.
 *     onApplyPromotion: Aktywacja kodu promocyjnego.
 *     onChangeQuantity: Zmiana liczby sztuk pozycji.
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
  locale,
  promoFeedback,
  onApplyPromotion,
  onChangeQuantity,
  onRemove,
  onRetry,
}: CartContentProps) {
  const t = useTranslations("cart");

  if (isLoading) {
    return <CartSkeleton />;
  }

  if (isError) {
    return (
      <div className="flex flex-col items-start gap-3" role="alert">
        <p className="text-sm text-destructive">{t("loadError")}</p>
        <Button
          className="h-10 border-input bg-transparent text-sm text-foreground hover:border-muted-foreground hover:bg-transparent hover:text-foreground"
          onClick={onRetry}
          type="button"
          variant="outline"
        >
          {t("retry")}
        </Button>
      </div>
    );
  }

  if (cart === null || isCartEmpty(cart)) {
    return <CartEmpty locale={locale} />;
  }

  return (
    <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
      <ul className="flex min-w-0 flex-1 flex-col border-t border-border">
        {cart.items.map((item) => (
          <CartLine
            error={lineError?.itemId === item.id ? lineError.message : null}
            isBusy={isBusy}
            item={item}
            key={item.id}
            locale={locale}
            onChangeQuantity={(quantity) => onChangeQuantity(item.id, quantity)}
            onRemove={() => onRemove(item.id)}
          />
        ))}
      </ul>
      <CartSummary
        cart={cart}
        isPromotionPending={isPromotionPending}
        locale={locale}
        onApplyPromotion={onApplyPromotion}
        promoFeedback={promoFeedback}
      />
    </div>
  );
}
