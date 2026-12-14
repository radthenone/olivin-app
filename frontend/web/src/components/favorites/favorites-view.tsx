"use client";

import Link from "next/link";
import type { Route } from "next";
import { useLocale, useTranslations } from "next-intl";
import type { Locale } from "@olivin/i18n";
import { useSession } from "@olivin/features/auth";
import {
  useAddFavoriteToCart,
  useFavorites,
  useRemoveFavorite,
  type FavoriteCardItem,
} from "@olivin/features/favorites";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

import { FavoriteCard } from "./favorite-card";

const SKELETON_COUNT = 4;

/** Szkielet pierwszego wiersza siatki ulubionych w trakcie ładowania. */
export function FavoritesGridSkeleton() {
  return (
    <div
      aria-busy="true"
      className="grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4"
    >
      {Array.from({ length: SKELETON_COUNT }).map((_, index) => (
        <div className="flex flex-col gap-2" key={index}>
          <Skeleton className="aspect-square w-full rounded-lg" />
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-4 w-1/3" />
        </div>
      ))}
    </div>
  );
}

interface FavoritesBodyProps {
  items: FavoriteCardItem[];
  isLoading: boolean;
  isError: boolean;
  locale: Locale;
  removeErrorSlug: string | null;
  onRetry: () => void;
  onRemove: (slug: string) => Promise<void>;
  onAddToCart: (variantId: string) => Promise<unknown>;
}

/** Treść siatki ulubionych z czytelnymi wczesnymi powrotami dla stanów. */
function FavoritesBody({
  items,
  isLoading,
  isError,
  locale,
  removeErrorSlug,
  onRetry,
  onRemove,
  onAddToCart,
}: FavoritesBodyProps) {
  const t = useTranslations("favorites");

  if (isLoading) {
    return <FavoritesGridSkeleton />;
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

  if (items.length === 0) {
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

  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
      {items.map((item) => (
        <FavoriteCard
          item={item}
          key={item.slug}
          locale={locale}
          onAddToCart={onAddToCart}
          onRemove={onRemove}
          removeError={removeErrorSlug === item.slug ? t("removeError") : null}
        />
      ))}
    </div>
  );
}

/**
 * Widok ekranu ulubionych web (#551, spec `docs/design/551.md`).
 *
 * Waluta pochodzi z dynamicznego loadera serwerowego (`FavoritesViewLoader`),
 * więc zmiana kraju w `DeliveryCountrySwitch` (`router.refresh()`) odświeża
 * ceny na liście. Obsługuje zalogowanego klienta oraz gościa z `localStorage`.
 *
 * Args:
 *     currency: Waluta katalogu wynikająca z kraju dostawy.
 */
export function FavoritesView({
  currency = "PLN",
}: {
  currency?: "PLN" | "EUR";
}) {
  const t = useTranslations("favorites");
  const locale = useLocale() as Locale;
  const { isAuthenticated, isChecking } = useSession();
  const isSessionReady = !isChecking;

  const { items, isLoading, isError, refetch } = useFavorites({
    isAuthenticated,
    isSessionReady,
    currency,
  });
  const { removeFavorite, removeErrorSlug } = useRemoveFavorite({
    isAuthenticated,
    currency,
  });
  const { addToCart } = useAddFavoriteToCart({ isAuthenticated });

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

      {isSessionReady && !isAuthenticated ? (
        <p className="text-sm text-muted-foreground">
          {t.rich("guestPrompt", {
            signIn: () => (
              <Link
                className="text-highlight underline underline-offset-3 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ring"
                href={`/${locale}/login` as Route}
              >
                {t("guestSignIn")}
              </Link>
            ),
          })}
        </p>
      ) : null}

      <FavoritesBody
        isError={isError}
        isLoading={isLoading}
        items={items}
        locale={locale}
        onAddToCart={addToCart}
        onRemove={removeFavorite}
        onRetry={() => void refetch()}
        removeErrorSlug={removeErrorSlug}
      />
    </>
  );
}
