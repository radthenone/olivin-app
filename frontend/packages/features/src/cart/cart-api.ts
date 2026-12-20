import {
  cartItemsDestroy,
  cartItemsPartialUpdate,
  cartPromotionCodeCreate,
  cartRetrieve,
} from "@olivin/api/generated/apps/cart/cart";
import type {
  Cart,
  CartRetrieveParams,
} from "@olivin/api/generated/apps/schemas";

import {
  readGuestCartToken,
  writeGuestCartToken,
  type GuestFavoritesStorage,
} from "../favorites/guest-favorites";

import { normalizePromotionCode } from "./cart-helpers";

/** Kontekst żądania koszyka: sesja klienta i magazyn tokena gościa. */
export interface CartRequestContext {
  /** Czy użytkownik jest zalogowany (wtedy koszyk wynika z sesji, nie z tokenu). */
  isAuthenticated: boolean;
  /** Opcjonalny magazyn tokena koszyka gościa (domyślnie `localStorage`). */
  guestStorage?: GuestFavoritesStorage | null;
}

/**
 * Wywołania API koszyka. Domyślnie wygenerowane funkcje Orvala; w testach
 * podmieniane atrapami, bez globalnych mocków modułów.
 */
export interface CartApi {
  cartRetrieve: typeof cartRetrieve;
  cartItemsPartialUpdate: typeof cartItemsPartialUpdate;
  cartItemsDestroy: typeof cartItemsDestroy;
  cartPromotionCodeCreate: typeof cartPromotionCodeCreate;
}

const generatedCartApi: CartApi = {
  cartRetrieve,
  cartItemsPartialUpdate,
  cartItemsDestroy,
  cartPromotionCodeCreate,
};

/**
 * Buduje opcje żądania: gość wysyła token koszyka w `X-Cart-Token`.
 *
 * Args:
 *     context: Stan logowania i magazyn tokena.
 *
 * Returns:
 *     Opcje `fetch` albo `undefined`, gdy nie ma czego dołączyć.
 */
function cartRequestOptions({
  isAuthenticated,
  guestStorage,
}: CartRequestContext): RequestInit | undefined {
  if (isAuthenticated) {
    return undefined;
  }
  const token = readGuestCartToken(guestStorage);
  return token ? { headers: { "X-Cart-Token": token } } : undefined;
}

/**
 * Zapamiętuje token koszyka gościa z odpowiedzi, żeby kolejne żądania trafiały do tego koszyka.
 *
 * Args:
 *     cart: Koszyk z odpowiedzi API.
 *     context: Stan logowania i magazyn tokena.
 *
 * Returns:
 *     Ten sam koszyk, bez zmian.
 */
function rememberGuestCartToken(cart: Cart, context: CartRequestContext): Cart {
  if (!context.isAuthenticated && cart.cartToken) {
    writeGuestCartToken(cart.cartToken, context.guestStorage);
  }
  return cart;
}

/**
 * Pobiera koszyk klienta albo gościa (`GET /cart/`).
 *
 * Args:
 *     params: Parametry zapytania, w tym waluta cen.
 *     context: Stan logowania i magazyn tokena gościa.
 *     api: Wywołania API; w testach atrapy.
 *
 * Returns:
 *     Pełny koszyk z aktualnymi cenami.
 */
export async function fetchCart(
  params: CartRetrieveParams,
  context: CartRequestContext,
  api: CartApi = generatedCartApi,
): Promise<Cart> {
  const response = await api.cartRetrieve(params, cartRequestOptions(context));
  return rememberGuestCartToken(response.data, context);
}

/**
 * Zmienia liczbę sztuk pozycji (`PATCH /cart/items/{id}/`).
 *
 * Zero sztuk usuwa pozycję po stronie API. Odpowiedź to cały koszyk, więc
 * wystarczy go podmienić w cache.
 *
 * Args:
 *     itemId: Identyfikator pozycji koszyka.
 *     quantity: Nowa liczba sztuk, 0–5.
 *     context: Stan logowania i magazyn tokena gościa.
 *     api: Wywołania API; w testach atrapy.
 *
 * Returns:
 *     Koszyk po zmianie.
 */
export async function changeCartItemQuantity(
  itemId: string,
  quantity: number,
  context: CartRequestContext,
  api: CartApi = generatedCartApi,
): Promise<Cart> {
  const response = await api.cartItemsPartialUpdate(
    itemId,
    { quantity },
    cartRequestOptions(context),
  );
  return rememberGuestCartToken(response.data, context);
}

/**
 * Usuwa pozycję z koszyka (`DELETE /cart/items/{id}/`).
 *
 * Args:
 *     itemId: Identyfikator pozycji koszyka.
 *     context: Stan logowania i magazyn tokena gościa.
 *     api: Wywołania API; w testach atrapy.
 *
 * Returns:
 *     Koszyk po usunięciu pozycji.
 */
export async function removeCartItem(
  itemId: string,
  context: CartRequestContext,
  api: CartApi = generatedCartApi,
): Promise<Cart> {
  const response = await api.cartItemsDestroy(
    itemId,
    cartRequestOptions(context),
  );
  return rememberGuestCartToken(response.data, context);
}

/**
 * Aktywuje kod promocyjny w koszyku (`POST /cart/promotion-code/`).
 *
 * Nowy kod zastępuje poprzedni. Nieznany lub nieaktywny kod API odrzuca
 * statusem 400.
 *
 * Args:
 *     rawCode: Kod wpisany przez klienta; normalizowany przed wysłaniem.
 *     context: Stan logowania i magazyn tokena gościa.
 *     api: Wywołania API; w testach atrapy.
 *
 * Returns:
 *     Koszyk z aktywną promocją.
 *
 * Raises:
 *     RangeError: Gdy kod jest pusty albo przekracza limit długości.
 */
export async function applyPromotionCode(
  rawCode: string,
  context: CartRequestContext,
  api: CartApi = generatedCartApi,
): Promise<Cart> {
  const code = normalizePromotionCode(rawCode);
  if (code === null) {
    throw new RangeError("Kod promocyjny jest pusty albo za długi.");
  }
  const response = await api.cartPromotionCodeCreate(
    { code },
    cartRequestOptions(context),
  );
  return rememberGuestCartToken(response.data, context);
}
