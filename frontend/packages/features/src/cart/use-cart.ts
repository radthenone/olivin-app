import { useCallback } from "react";
import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import type {
  Cart,
  CartRetrieveParams,
} from "@olivin/api/generated/apps/schemas";

import {
  applyPromotionCode,
  changeCartItemQuantity,
  fetchCart,
  removeCartItem,
  type CartRequestContext,
} from "./cart-api";
import { cartQueryKey } from "./cart-helpers";

export interface UseCartParams extends CartRequestContext {
  /** Czy stan sesji jest już znany (zapobiega przedwczesnemu zapytaniu gościa). */
  isSessionReady?: boolean;
  /** Waluta cen koszyka wynikająca z kraju dostawy. */
  currency?: CartRetrieveParams["currency"];
}

/**
 * Wczytuje koszyk klienta albo gościa (`GET /cart/`).
 *
 * Args:
 *     params: Stan sesji, waluta cen i magazyn tokena gościa.
 *
 * Returns:
 *     Koszyk (`null` przed pierwszą odpowiedzią), stan ładowania i błędu oraz `refetch`.
 */
export function useCart({
  isAuthenticated,
  isSessionReady = true,
  currency,
  guestStorage,
}: UseCartParams) {
  const query = useQuery({
    queryKey: cartQueryKey(isAuthenticated, currency),
    queryFn: () => fetchCart({ currency }, { isAuthenticated, guestStorage }),
    enabled: isSessionReady,
  });

  return {
    cart: query.data ?? null,
    isLoading: query.isPending,
    isError: query.isError,
    refetch: query.refetch,
  };
}

/**
 * Czy waluta to złote, w których backend zwraca odpowiedź mutacji.
 *
 * Args:
 *     currency: Waluta z parametru koszyka; brak albo pusty napis to złote.
 *
 * Returns:
 *     `true` dla PLN, także bez waluty (backend liczy wtedy w złotych).
 */
function isPlnCurrency(currency: string | undefined): boolean {
  return !currency || currency.toUpperCase() === "PLN";
}

/**
 * Wpisuje koszyk z odpowiedzi mutacji do cache albo unieważnia wpis.
 *
 * `PATCH`, `DELETE` i kod promocyjny zawsze zwracają koszyk w złotych, bo kurs
 * liczy tylko `GET`. W PLN odpowiedź trafia prosto do cache. W innej walucie
 * wpis się unieważnia, więc ekran dociąga koszyk w tej walucie zamiast pokazać
 * kwoty w złotych.
 *
 * Args:
 *     queryClient: Klient cache TanStack Query.
 *     params: Stan sesji i waluta cen, pod którą leży wpis.
 *     cart: Koszyk z odpowiedzi mutacji.
 */
export async function storeCartResponse(
  queryClient: QueryClient,
  {
    isAuthenticated,
    currency,
  }: Pick<UseCartParams, "isAuthenticated" | "currency">,
  cart: Cart,
): Promise<void> {
  const queryKey = cartQueryKey(isAuthenticated, currency);
  if (isPlnCurrency(currency)) {
    queryClient.setQueryData(queryKey, cart);
    return;
  }
  await queryClient.invalidateQueries({ queryKey });
}

/**
 * Mutacje koszyka: zmiana ilości, usunięcie pozycji i kod promocyjny.
 *
 * Każda odpowiedź zawiera cały koszyk, więc hook podmienia nim wpis w cache
 * i ekran przelicza sumę bez osobnego odczytu. W walucie innej niż PLN wpis
 * tylko się unieważnia (zob. `storeCartResponse`).
 *
 * Args:
 *     params: Stan sesji, waluta cen i magazyn tokena gościa.
 *
 * Returns:
 *     Funkcje mutacji zwracające obietnicę koszyka oraz flagi trwającego zapytania.
 */
export function useCartMutations({
  isAuthenticated,
  currency,
  guestStorage,
}: UseCartParams) {
  const queryClient = useQueryClient();
  const context = { isAuthenticated, guestStorage };

  const storeCart = useCallback(
    (cart: Cart) =>
      storeCartResponse(queryClient, { isAuthenticated, currency }, cart),
    [queryClient, isAuthenticated, currency],
  );

  const quantityMutation = useMutation({
    mutationFn: ({ itemId, quantity }: { itemId: string; quantity: number }) =>
      changeCartItemQuantity(itemId, quantity, context),
    onSuccess: storeCart,
  });

  const removeMutation = useMutation({
    mutationFn: (itemId: string) => removeCartItem(itemId, context),
    onSuccess: storeCart,
  });

  const promotionMutation = useMutation({
    mutationFn: (code: string) => applyPromotionCode(code, context),
    onSuccess: storeCart,
  });

  return {
    changeQuantity: quantityMutation.mutateAsync,
    removeItem: removeMutation.mutateAsync,
    applyPromotion: promotionMutation.mutateAsync,
    isItemPending: quantityMutation.isPending || removeMutation.isPending,
    isPromotionPending: promotionMutation.isPending,
  };
}
