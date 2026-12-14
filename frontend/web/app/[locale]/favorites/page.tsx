import { Suspense } from "react";
import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";

import { FavoritesGridSkeleton } from "@/components/favorites/favorites-view";
import { FavoritesViewLoader } from "@/components/favorites/favorites-view-loader";
import { routing } from "@/i18n/routing";

/**
 * Strona ulubionych produktów (#551, spec `docs/design/551.md`).
 *
 * Dostępna dla zalogowanego klienta oraz gościa pod `/{locale}/favorites`.
 */
export default async function FavoritesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  return (
    <main className="flex w-full flex-col gap-5 p-5 sm:px-10 sm:py-7">
      <Suspense fallback={<FavoritesGridSkeleton />}>
        <FavoritesViewLoader />
      </Suspense>
    </main>
  );
}
