import type { Route } from "next";
import Link from "next/link";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { buildPaginationHref } from "@/lib/catalog-pagination";

/**
 * Stronicowanie listy zamówień (#552, spec `docs/design/552.md`).
 *
 * Adresy `?page=X` i wygląd jak w `components/catalog/pagination.tsx`, ale
 * klienckie: lista zamówień pobierana jest w przeglądarce, a tamten komponent
 * jest serwerowy (async), więc nie da się go tu osadzić.
 *
 * Args:
 *     basePath: Ścieżka listy, np. `/pl/orders`.
 *     currentPage: Bieżący numer strony od 1.
 *     totalPages: Łączna liczba stron; poniżej dwóch nic nie renderuje.
 */
export function OrdersPagination({
  basePath,
  currentPage,
  totalPages,
}: {
  basePath: string;
  currentPage: number;
  totalPages: number;
}) {
  const t = useTranslations("catalog.pagination");

  if (totalPages <= 1) {
    return null;
  }

  const hasPrevious = currentPage > 1;
  const hasNext = currentPage < totalPages;

  return (
    <nav
      aria-label={t("label")}
      className="mt-8 flex items-center justify-between gap-4 border-t border-border pt-6"
    >
      {hasPrevious ? (
        <Button asChild variant="outline">
          <Link href={buildPaginationHref(basePath, currentPage - 1) as Route}>
            {t("previous")}
          </Link>
        </Button>
      ) : (
        <Button disabled type="button" variant="outline">
          {t("previous")}
        </Button>
      )}

      <span className="text-sm text-muted-foreground">
        {t("pageOf", { page: currentPage, totalPages })}
      </span>

      {hasNext ? (
        <Button asChild variant="outline">
          <Link href={buildPaginationHref(basePath, currentPage + 1) as Route}>
            {t("next")}
          </Link>
        </Button>
      ) : (
        <Button disabled type="button" variant="outline">
          {t("next")}
        </Button>
      )}
    </nav>
  );
}
