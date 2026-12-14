"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import { useLocale, useTranslations } from "next-intl";
import type { Locale } from "@olivin/i18n";
import { useSession } from "@olivin/features/auth";
import {
  currencyFromDeliveryCountry,
  readDeliveryCountryCookie,
} from "@olivin/features/catalog";
import {
  useAddFavoriteToCart,
  useFavorites,
  useRemoveFavorite,
} from "@olivin/features/favorites";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

import { FavoriteCard } from "./favorite-card";

const SKELETON_COUNT = 4;

/** Szkielet pierwszego wiersza siatki ulubionych w trakcie ładowania. */
function FavoritesGridSkeleton() {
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

/**
 * Widok ekranu ulubionych web (#551, spec `docs/design/551.md`).
 *
 * Obsługuje zarówno zalogowanego klienta (`GET /favorites/`, `DELETE /favorites/{slug}/`),
 * jak i gościa (`localStorage` + `GET /products/?slug=...`) z zachętą do logowania.
 */
export function FavoritesView() {
  const t = useTranslations("favorites");
  const locale = useLocale() as Locale;
  const { isAuthenticated, isChecking } = useSession();
  const [mounted, setMounted] = useState(false);
  const [currency, setCurrency] = useState<"PLN" | "EUR">("PLN");

  // Odczyt ciasteczka kraju dostawy dopiero po hydracji zapobiega rozjazdowi SSR/CSR.
  useEffect(() => {
    setMounted(true);
    setCurrency(currencyFromDeliveryCountry(readDeliveryCountryCookie()));
  }, []);

  const isSessionReady = mounted && !isChecking;

  const { items, isLoading, isError, refetch } = useFavorites({
    isAuthenticated,
    isSessionReady,
    currency,
  });
  const { removeFavorite, removeErrorSlug } = useRemoveFavorite({
    isAuthenticated,
    currency,
  });
  const { addToCart } = useAddFavoriteToCart();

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

      {isLoading ? (
        <FavoritesGridSkeleton />
      ) : isError ? (
        <div className="flex flex-col items-start gap-3" role="alert">
          <p className="text-sm text-destructive">{t("loadError")}</p>
          <Button
            className="h-10 border-input bg-transparent text-sm text-foreground hover:border-muted-foreground hover:bg-transparent hover:text-foreground"
            onClick={() => void refetch()}
            type="button"
            variant="outline"
          >
            {t("retry")}
          </Button>
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-start gap-2">
          <p className="text-sm text-muted-foreground">{t("empty")}</p>
          <Link
            className="text-sm text-highlight underline underline-offset-3 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ring"
            href={`/${locale}/products` as Route}
          >
            {t("continueShopping")}
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
          {items.map((item) => (
            <FavoriteCard
              item={item}
              key={item.slug}
              locale={locale}
              onAddToCart={addToCart}
              onRemove={removeFavorite}
              removeError={
                removeErrorSlug === item.slug ? t("removeError") : null
              }
            />
          ))}
        </div>
      )}
    </>
  );
}
