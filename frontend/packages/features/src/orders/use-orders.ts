import {
  keepPreviousData,
  useInfiniteQuery,
  useQuery,
} from "@tanstack/react-query";
import {
  getOrdersListQueryKey,
  ordersList,
} from "@olivin/api/generated/apps/orders/orders";
import type { PaginatedOrderList } from "@olivin/api/generated/apps/schemas";

export interface UseOrdersParams {
  /** Czy użytkownik jest zalogowany; historia zamówień wymaga konta. */
  isAuthenticated: boolean;
  /** Czy stan sesji jest już znany (zapobiega przedwczesnemu zapytaniu). */
  isSessionReady?: boolean;
}

export interface UseOrdersPageParams extends UseOrdersParams {
  /** Numer strony od 1 (web: parametr `?page=` w adresie). */
  page: number;
}

/**
 * Pobiera jedną stronę `GET /orders/` dla zalogowanego klienta.
 *
 * Args:
 *     page: Numer strony od 1.
 *     signal: Sygnał przerwania żądania.
 *     fetchPage: Funkcja pobierająca stronę (domyślnie `ordersList` z Orvala).
 *
 * Returns:
 *     Odpowiedź z paginowaną listą zamówień.
 */
export function fetchOrdersPage(
  page: number,
  signal?: AbortSignal,
  fetchPage: typeof ordersList = ordersList,
) {
  return fetchPage({ page }, { signal });
}

/**
 * Numer kolejnej strony dla `useInfiniteQuery`; `undefined` na ostatniej stronie.
 *
 * Args:
 *     lastPage: Ostatnio pobrana strona.
 *     allPages: Wszystkie dotąd pobrane strony, łącznie z ostatnią.
 *
 * Returns:
 *     Numer kolejnej strony albo `undefined`, gdy API nie ma następnej.
 */
export function nextOrdersPageParam(
  lastPage: PaginatedOrderList,
  allPages: readonly PaginatedOrderList[],
): number | undefined {
  return lastPage.next ? allPages.length + 1 : undefined;
}

/**
 * Jedna strona zamówień dla widoku z numerowaną paginacją (web).
 *
 * Args:
 *     params: Numer strony oraz stan sesji.
 *
 * Returns:
 *     Wynik zapytania TanStack Query z paginowaną listą.
 */
export function useOrdersPage({
  page,
  isAuthenticated,
  isSessionReady = true,
}: UseOrdersPageParams) {
  return useQuery({
    queryKey: getOrdersListQueryKey({ page }),
    queryFn: async ({ signal }) => (await fetchOrdersPage(page, signal)).data,
    enabled: isAuthenticated && isSessionReady,
    placeholderData: keepPreviousData,
  });
}

/**
 * Lista zamówień dopinana kolejnymi stronami (mobile, `onEndReached`).
 *
 * Args:
 *     params: Stan logowania i sesji.
 *
 * Returns:
 *     Wynik `useInfiniteQuery` z kolejnymi stronami listy.
 */
export function useOrdersInfinite({
  isAuthenticated,
  isSessionReady = true,
}: UseOrdersParams) {
  return useInfiniteQuery({
    queryKey: [...getOrdersListQueryKey(), "infinite"],
    queryFn: async ({ pageParam, signal }) =>
      (await fetchOrdersPage(pageParam, signal)).data,
    initialPageParam: 1,
    getNextPageParam: nextOrdersPageParam,
    enabled: isAuthenticated && isSessionReady,
  });
}
