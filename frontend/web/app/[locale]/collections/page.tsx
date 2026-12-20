import { getCollectionPromotionPercent } from "@olivin/features/catalog/server";
import type { Locale } from "@olivin/i18n";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";

import { CollectionGrid } from "@/components/catalog/collection-grid";
import { Pagination } from "@/components/catalog/pagination";
import { routing } from "@/i18n/routing";
import {
  getCollectionsListForPage,
  getPromotionsListForPage,
} from "@/lib/catalog-api";
import { calculateTotalPages, parsePageNumber } from "@/lib/catalog-pagination";

export const instant = false;

const PAGE_SIZE = 24;

/**
 * Lista opublikowanych kolekcji (#549).
 *
 * Link „Kolekcje” w panelu bocznym prowadzi tutaj. Strona leży w kolumnie
 * treści obok panelu, więc renderuje tylko własny `<main>`.
 */
export default async function CollectionsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  const rawSearchParams = await searchParams;
  const currentPage = parsePageNumber(rawSearchParams.page);

  const [collections, promotions] = await Promise.all([
    getCollectionsListForPage(
      { page: currentPage, pageSize: PAGE_SIZE },
      locale as Locale,
    ),
    getPromotionsListForPage().catch(() => []),
  ]);

  // `?page=` poza zakresem: API odpowiada 404, strona też.
  if (!collections) {
    notFound();
  }

  const t = await getTranslations({ locale });

  const promotionLabels: Record<string, string> = {};
  for (const collection of collections.results) {
    const percent = getCollectionPromotionPercent(collection.id, promotions);
    if (percent !== null) {
      promotionLabels[collection.id] = t("catalog.collection.promotion", {
        percent,
      });
    }
  }

  return (
    <main className="flex w-full flex-col gap-5 p-5 sm:px-10 sm:py-7">
      <header className="flex flex-col gap-1">
        <p className="text-xs uppercase tracking-widest text-muted-foreground">
          {t("catalog.collection.eyebrow")}
        </p>
        <h1 className="font-display text-3xl font-medium italic text-foreground sm:text-4xl">
          {t("catalog.collection.heading")}
        </h1>
      </header>

      {collections.results.length === 0 ? (
        <p className="text-sm text-muted-foreground" role="status">
          {t("catalog.collection.empty")}
        </p>
      ) : (
        <CollectionGrid
          collections={collections.results}
          limitedLabel={t("catalog.collection.limited")}
          locale={locale as Locale}
          promotionLabels={promotionLabels}
        />
      )}

      <Pagination
        basePath={`/${locale}/collections`}
        currentPage={currentPage}
        locale={locale as Locale}
        searchParams={rawSearchParams}
        totalPages={calculateTotalPages(collections.count, PAGE_SIZE)}
      />
    </main>
  );
}
