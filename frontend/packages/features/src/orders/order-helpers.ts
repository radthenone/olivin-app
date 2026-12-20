import type {
  OrderItem,
  OrderStatusEnum,
} from "@olivin/api/generated/apps/schemas";

/** Rozmiar strony `GET /orders/` po stronie backendu (`StandardPagination`). */
export const ORDERS_PAGE_SIZE = 24;

/** Rola koloru plakietki statusu z `@olivin/tokens`; kolor tylko grupuje, tekst niesie etykietę. */
export type OrderStatusRole =
  "status-info" | "status-ship" | "status-ok" | "muted";

const STATUS_ROLES: Record<OrderStatusEnum, OrderStatusRole> = {
  pending: "status-info",
  paid: "status-info",
  in_production: "status-info",
  packed: "status-info",
  shipped: "status-ship",
  delivered: "status-ok",
  cancelled: "muted",
  returned: "muted",
};

/**
 * Rola koloru plakietki dla statusu zamówienia (tabela „Statusy” w `docs/design/552.md`).
 *
 * Args:
 *     status: Etap cyklu życia zamówienia z API.
 *
 * Returns:
 *     Nazwa roli koloru z `@olivin/tokens`.
 */
export function orderStatusRole(status: OrderStatusEnum): OrderStatusRole {
  return STATUS_ROLES[status];
}

/**
 * Liczba sztuk w zamówieniu: suma ilości pozycji (para liczy się jak w koszyku).
 *
 * Args:
 *     items: Pozycje zamówienia.
 *
 * Returns:
 *     Łączna liczba sztuk.
 */
export function countOrderPieces(
  items: readonly Pick<OrderItem, "quantity">[],
): number {
  return items.reduce((total, item) => total + item.quantity, 0);
}

/**
 * Data złożenia zamówienia w formacie lokalnym.
 *
 * Args:
 *     createdAt: Znacznik czasu z API (ISO 8601).
 *     locale: Język interfejsu (`pl` albo `en`).
 *
 * Returns:
 *     Data w formacie języka, np. `10 gru 2026` albo `Dec 10, 2026`.
 */
export function formatOrderDate(createdAt: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(
    new Date(createdAt),
  );
}
