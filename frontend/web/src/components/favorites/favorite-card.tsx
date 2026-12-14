"use client";

import { useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import { useTranslations } from "next-intl";
import type { Locale } from "@olivin/i18n";
import { formatMoney } from "@olivin/money";
import {
  getPrimaryVariantImage,
  resolveFavoriteCartAction,
  type FavoriteCardItem,
} from "@olivin/features/favorites";

import { CartIcon, HeartIcon } from "@/components/shell/icons";
import { Button } from "@/components/ui/button";

export interface FavoriteCardProps {
  /** Dane produktu z `GET /favorites/` lub `GET /products/?slug=`. */
  item: FavoriteCardItem;
  /** Aktywny język interfejsu. */
  locale: Locale;
  /** Usuwa produkt z ulubionych po slugu. */
  onRemove: (slug: string) => Promise<void>;
  /** Dodaje wariant do koszyka (gdy `variantCount === 1`). */
  onAddToCart: (variantId: string) => Promise<unknown>;
  /** Komunikat błędu usunięcia z ulubionych przypisany do tej karty. */
  removeError?: string | null;
}

/**
 * Karta produktu na ekranie ulubionych web (#551, spec `docs/design/551.md`).
 *
 * Układ: obraz 1:1 z przyciskiem „Usuń z ulubionych” w prawym górnym rogu,
 * nazwa i cena najtańszego wariantu oraz przycisk obrysowy „Do koszyka”.
 */
export function FavoriteCard({
  item,
  locale,
  onRemove,
  onAddToCart,
  removeError,
}: FavoriteCardProps) {
  const t = useTranslations("favorites");
  const [cartFeedback, setCartFeedback] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);
  const [isAdding, setIsAdding] = useState(false);

  const primary = getPrimaryVariantImage(item.cheapestVariant);
  const productHref = `/${locale}/products/${item.slug}` as Route;
  const formattedPrice = item.cheapestVariant?.price
    ? formatMoney(item.cheapestVariant.price, locale)
    : null;
  const cartAction = resolveFavoriteCartAction(item);

  const handleRemove = () => {
    void onRemove(item.slug).catch(() => {
      // Błąd usunięcia jest sygnalizowany przez `removeError` z rodzica.
    });
  };

  const handleAddToCart = async () => {
    if (!item.cheapestVariant || isAdding) {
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
    <article className="group flex flex-col gap-2">
      <div className="relative aspect-square w-full overflow-hidden rounded-lg border border-border bg-card">
        <Link
          className="block size-full focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ring"
          href={productHref}
        >
          {primary ? (
            // eslint-disable-next-line @next/next/no-img-element -- obrazy z S3 bez optymalizatora Next
            <img
              alt={primary.image.altText || item.name}
              className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
              height={400}
              src={primary.url}
              width={400}
            />
          ) : null}
        </Link>
        <button
          aria-label={t("remove")}
          aria-pressed="true"
          className="absolute top-1.5 right-1.5 inline-flex size-10 items-center justify-center rounded-full bg-background/60 text-highlight transition-opacity hover:bg-background/80 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ring"
          onClick={handleRemove}
          type="button"
        >
          <HeartIcon className="size-5" filled />
        </button>
      </div>

      <div className="flex flex-col gap-0.5">
        <Link
          className="line-clamp-2 text-sm text-foreground transition-colors hover:text-highlight focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ring"
          href={productHref}
        >
          {item.name}
        </Link>
        {formattedPrice ? (
          <p className="text-sm text-muted-foreground">{formattedPrice}</p>
        ) : null}
      </div>

      {cartAction === "select_variant" ? (
        <Button
          asChild
          className="h-10 w-full border-input bg-transparent text-sm text-foreground hover:border-muted-foreground hover:bg-transparent hover:text-foreground"
          variant="outline"
        >
          <Link href={productHref}>
            <CartIcon className="size-4" />
            {t("addToCart")}
          </Link>
        </Button>
      ) : (
        <Button
          className="h-10 w-full border-input bg-transparent text-sm text-foreground hover:border-muted-foreground hover:bg-transparent hover:text-foreground"
          disabled={cartAction === "unavailable" || isAdding}
          onClick={handleAddToCart}
          type="button"
          variant="outline"
        >
          <CartIcon className="size-4" />
          {t("addToCart")}
        </Button>
      )}

      {cartFeedback ? (
        <p
          className={
            cartFeedback.kind === "error"
              ? "text-sm text-destructive"
              : "text-sm text-highlight"
          }
          role={cartFeedback.kind === "error" ? "alert" : "status"}
        >
          {cartFeedback.text}
        </p>
      ) : null}

      {removeError ? (
        <p className="text-sm text-destructive" role="alert">
          {removeError}
        </p>
      ) : null}
    </article>
  );
}
