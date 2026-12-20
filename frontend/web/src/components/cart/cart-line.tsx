"use client";

import Link from "next/link";
import type { Route } from "next";
import { useTranslations } from "next-intl";
import type { Locale } from "@olivin/i18n";
import type { CartItem } from "@olivin/api/generated/apps/schemas";
import { formatMoney } from "@olivin/money";
import {
  canDecreaseCartQuantity,
  canIncreaseCartQuantity,
  formatCartVariantSpec,
} from "@olivin/features/cart";

import { ICON_BUTTON_CLASS } from "@/components/shell/icon-button";
import { TrashIcon } from "@/components/shell/icons";
import { cn } from "@/lib/utils";

export interface CartLineProps {
  /** Pozycja koszyka z API. */
  item: CartItem;
  locale: Locale;
  /** Czy trwa zmiana koszyka; blokuje sterowanie wszystkimi pozycjami. */
  isBusy: boolean;
  /** Komunikat błędu tej pozycji albo `null`. */
  error: string | null;
  onChangeQuantity: (quantity: number) => Promise<void>;
  onRemove: () => Promise<void>;
}

const STEPPER_BUTTON_CLASS =
  "inline-flex size-9 items-center justify-center text-foreground transition-colors hover:text-highlight disabled:opacity-50 disabled:hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ring";

/**
 * Wiersz pozycji koszyka web (#550, spec `docs/design/550.md`, wiersz koszyka).
 *
 * Miniatura prowadzi do produktu, pod nazwą stoi wariant (metal i rozmiar albo
 * długość), para i grawer. Stepper ilości ma przyciski 36 px z `aria-label`,
 * a „Usuń z koszyka” to przycisk-ikona 44 px.
 *
 * Args:
 *     item: Pozycja koszyka z API.
 *     locale: Język adresów i formatowania kwot.
 *     isBusy: Czy trwa zmiana koszyka.
 *     error: Komunikat błędu tej pozycji.
 *     onChangeQuantity: Callback nowej liczby sztuk (1–5).
 *     onRemove: Callback usunięcia pozycji.
 */
export function CartLine({
  item,
  locale,
  isBusy,
  error,
  onChangeQuantity,
  onRemove,
}: CartLineProps) {
  const t = useTranslations("cart");
  const tCatalog = useTranslations("catalog");
  const { variant } = item;
  const productHref = `/${locale}/products/${variant.productSlug}` as Route;
  const specLabel = formatCartVariantSpec(
    tCatalog(`metalColor.${variant.metalColor}`),
    variant,
  );

  return (
    <li className="flex gap-3.5 border-b border-border py-3.5">
      <Link
        aria-hidden="true"
        className="relative size-21 shrink-0 overflow-hidden rounded-lg border border-border bg-card"
        href={productHref}
        tabIndex={-1}
      >
        {variant.thumbnailUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- obrazy z S3 bez optymalizatora Next
          <img
            alt=""
            className="size-full object-cover"
            height={84}
            src={variant.thumbnailUrl}
            width={84}
          />
        ) : null}
      </Link>

      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-start justify-between gap-2">
          <Link
            className="min-w-0 text-sm text-foreground transition-colors hover:text-highlight focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ring"
            href={productHref}
          >
            {variant.productName}
          </Link>
          <p className="shrink-0 text-sm text-foreground">
            {formatMoney(item.lineTotal, locale)}
          </p>
        </div>
        {specLabel ? (
          <p className="text-xs text-muted-foreground">{specLabel}</p>
        ) : null}
        {item.isPair ? (
          <p className="text-xs text-muted-foreground">{t("pair")}</p>
        ) : null}
        {item.engravingText ? (
          <p className="text-xs text-muted-foreground">
            {t("engraving", { text: item.engravingText })}
          </p>
        ) : null}

        <div className="mt-auto flex items-center justify-between gap-2 pt-2">
          <div className="inline-flex items-center rounded-md border border-input">
            <button
              aria-label={t("decreaseQuantity")}
              className={STEPPER_BUTTON_CLASS}
              disabled={isBusy || !canDecreaseCartQuantity(item.quantity)}
              onClick={() => void onChangeQuantity(item.quantity - 1)}
              type="button"
            >
              <span aria-hidden="true">−</span>
            </button>
            <span
              aria-live="polite"
              className="min-w-6 text-center text-sm text-foreground"
            >
              {item.quantity}
            </span>
            <button
              aria-label={t("increaseQuantity")}
              className={STEPPER_BUTTON_CLASS}
              disabled={isBusy || !canIncreaseCartQuantity(item.quantity)}
              onClick={() => void onChangeQuantity(item.quantity + 1)}
              type="button"
            >
              <span aria-hidden="true">+</span>
            </button>
          </div>

          <button
            aria-label={t("remove")}
            className={cn(ICON_BUTTON_CLASS, "text-muted-foreground")}
            disabled={isBusy}
            onClick={() => void onRemove()}
            type="button"
          >
            <TrashIcon className="size-5" />
          </button>
        </div>

        {error ? (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    </li>
  );
}
