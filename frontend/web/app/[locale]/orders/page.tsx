import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";

import { OrdersView } from "@/components/orders/orders-view";
import { routing } from "@/i18n/routing";
import { parsePageNumber } from "@/lib/catalog-pagination";

// Numer strony czytamy z searchParams w ciele strony, więc nie ma statycznej powłoki (jak w listach katalogu).
export const instant = false;

/**
 * Strona zamówień klienta web (#552, spec `docs/design/552.md`).
 *
 * Dostępna tylko dla zalogowanego klienta; gościa widok przekierowuje na
 * logowanie. Numer strony przychodzi w `?page=` (strony numerowane, 24 na stronę).
 */
export default async function OrdersPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ page?: string | string[] }>;
}) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  const { page } = await searchParams;

  return (
    <main className="flex w-full flex-col gap-5 p-5 sm:px-10 sm:py-7">
      <OrdersView page={parsePageNumber(page)} />
    </main>
  );
}
