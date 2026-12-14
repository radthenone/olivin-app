"use client";

import type { Route } from "next";
import Link from "next/link";
import { redirect, useRouter } from "next/navigation";
import { useEffect } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { Locale } from "@olivin/i18n";
import { ApiError } from "@olivin/api";
import type { Order } from "@olivin/api/generated/apps/schemas";
import { useSession } from "@olivin/features/auth";
import {
  ORDERS_PAGE_SIZE,
  countOrderPieces,
  formatOrderDate,
  useOrdersPage,
} from "@olivin/features/orders";
import { formatMoney } from "@olivin/money";

import { ArrowRightIcon } from "@/components/shell/icons";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { calculateTotalPages } from "@/lib/catalog-pagination";

import { OrderStatusBadge } from "./order-status-badge";
import { OrdersPagination } from "./orders-pagination";

const SKELETON_ROWS = 3;

/** Szkielet trzech wierszy zamówień w trakcie ładowania. */
export function OrdersListSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col border-t border-border">
      {Array.from({ length: SKELETON_ROWS }).map((_, index) => (
        <div
          className="flex flex-wrap items-center gap-x-5 gap-y-3 border-b border-border py-4"
          key={index}
        >
          <div className="flex flex-1 basis-40 flex-col gap-1">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
          </div>
          <Skeleton className="h-6 w-24 rounded-full" />
          <Skeleton className="h-5 w-20" />
          <Skeleton className="h-10 w-24" />
        </div>
      ))}
    </div>
  );
}

/** Jeden wiersz listy: numer, data, liczba sztuk, status, kwota i „Szczegóły”. */
function OrderRow({ order, locale }: { order: Order; locale: Locale }) {
  const t = useTranslations("orders");
  const pieces = countOrderPieces(order.items);

  return (
    <li className="flex flex-wrap items-center gap-x-5 gap-y-3 border-b border-border py-4">
      <div className="flex flex-1 basis-40 flex-col gap-0.5">
        <p className="text-base font-medium text-foreground">
          {t("orderNumber", { number: order.number })}
        </p>
        <p className="text-xs text-muted-foreground">
          {`${formatOrderDate(order.createdAt, locale)} · ${t("pieces", { count: pieces })}`}
        </p>
      </div>
      <OrderStatusBadge status={order.status} />
      <p className="min-w-24 text-right text-base text-foreground">
        {formatMoney(order.total, locale)}
      </p>
      <Button asChild className="h-10 px-3.5 text-sm" variant="outline">
        <Link href={`/${locale}/orders/${order.number}` as Route}>
          {t("details")}
          <ArrowRightIcon className="size-4" />
        </Link>
      </Button>
    </li>
  );
}

/**
 * Czy błąd listy oznacza numer strony poza zakresem. DRF zwraca 404 dla `page`
 * większego niż liczba stron; 404 na pierwszej stronie zostaje zwykłym błędem.
 *
 * Args:
 *     error: Błąd z zapytania o listę zamówień.
 *     page: Numer strony z adresu.
 *
 * Returns:
 *     True, gdy należy przekierować na pierwszą stronę.
 */
export function isPageOutOfRange(error: unknown, page: number): boolean {
  return page > 1 && error instanceof ApiError && error.response.status === 404;
}

/** Przekierowuje gościa na logowanie; po odczytaniu sesji, bez zapytania o zamówienia. */
function OrdersAuthRedirect({ locale }: { locale: Locale }) {
  const router = useRouter();

  useEffect(() => {
    router.replace(`/${locale}/login` as Route);
  }, [locale, router]);

  return null;
}

/**
 * Widok listy zamówień web (#552, spec `docs/design/552.md`).
 *
 * Lista pochodzi z `GET /orders/` dla zalogowanego klienta. Gość trafia na
 * logowanie, a numer strony poza zakresem na pierwszą. Numer strony z `?page=`
 * przychodzi jako prop z route'u.
 *
 * Args:
 *     page: Numer strony od 1.
 */
export function OrdersView({ page }: { page: number }) {
  const t = useTranslations("orders");
  const locale = useLocale() as Locale;
  const { isAuthenticated, isChecking } = useSession();
  const isSessionReady = !isChecking;

  const query = useOrdersPage({ page, isAuthenticated, isSessionReady });
  if (isPageOutOfRange(query.error, page)) {
    redirect(`/${locale}/orders`);
  }
  const orders = query.data?.results ?? [];
  const totalPages = calculateTotalPages(
    query.data?.count ?? 0,
    ORDERS_PAGE_SIZE,
  );
  const isEmpty = Boolean(query.data) && !query.isError && orders.length === 0;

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
        <OrdersAuthRedirect locale={locale} />
      ) : null}

      {!isSessionReady || query.isPending ? <OrdersListSkeleton /> : null}

      {query.isError ? (
        <div className="flex flex-col items-start gap-3" role="alert">
          <p className="text-sm text-destructive">{t("loadError")}</p>
          <Button
            className="h-10 text-sm"
            onClick={() => void query.refetch()}
            type="button"
            variant="outline"
          >
            {t("retry")}
          </Button>
        </div>
      ) : null}

      {isEmpty ? (
        <div className="flex flex-col items-start gap-2">
          <p className="text-sm text-muted-foreground">{t("empty")}</p>
          <Link
            className="text-sm text-highlight underline underline-offset-3 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ring"
            href={`/${locale}/products` as Route}
          >
            {t("continueShopping")}
          </Link>
        </div>
      ) : null}

      {orders.length > 0 ? (
        <>
          <ul className="flex flex-col border-t border-border">
            {orders.map((order) => (
              <OrderRow key={order.id} locale={locale} order={order} />
            ))}
          </ul>
          <OrdersPagination
            basePath={`/${locale}/orders`}
            currentPage={page}
            totalPages={totalPages}
          />
        </>
      ) : null}
    </>
  );
}
