import type { Cart } from "@olivin/api/generated/apps/schemas";

/** Najmniejsza liczba sztuk w pozycji koszyka. */
export const CART_MIN_QUANTITY = 1;

/** Największa liczba sztuk w pozycji koszyka (limit API). */
export const CART_MAX_QUANTITY = 5;

/** Najdłuższy kod promocyjny przyjmowany przez API. */
export const PROMOTION_CODE_MAX_LENGTH = 32;

/**
 * Zmienia liczbę sztuk o `delta`, trzymając wynik w limicie koszyka.
 *
 * Args:
 *     quantity: Aktualna liczba sztuk pozycji.
 *     delta: Zmiana, np. `-1` albo `1`.
 *
 * Returns:
 *     Nowa liczba sztuk z zakresu 1–5.
 */
export function clampCartQuantity(quantity: number, delta: number): number {
  return Math.min(
    CART_MAX_QUANTITY,
    Math.max(CART_MIN_QUANTITY, quantity + delta),
  );
}

/**
 * Sprawdza, czy pozycję można zmniejszyć bez usuwania jej z koszyka.
 *
 * Args:
 *     quantity: Aktualna liczba sztuk pozycji.
 *
 * Returns:
 *     `true`, gdy po zmniejszeniu zostaje co najmniej jedna sztuka.
 */
export function canDecreaseCartQuantity(quantity: number): boolean {
  return quantity > CART_MIN_QUANTITY;
}

/**
 * Sprawdza, czy pozycję można zwiększyć w ramach limitu koszyka.
 *
 * Args:
 *     quantity: Aktualna liczba sztuk pozycji.
 *
 * Returns:
 *     `true`, gdy liczba sztuk nie osiągnęła limitu.
 */
export function canIncreaseCartQuantity(quantity: number): boolean {
  return quantity < CART_MAX_QUANTITY;
}

/**
 * Normalizuje kod promocyjny przed wysłaniem do API.
 *
 * API ignoruje wielkość liter, więc kod idzie bez spacji i wielkimi literami.
 *
 * Args:
 *     input: Tekst wpisany przez klienta.
 *
 * Returns:
 *     Kod gotowy do wysłania albo `null`, gdy pole jest puste lub za długie.
 */
export function normalizePromotionCode(input: string): string | null {
  const code = input.trim().toUpperCase();
  if (code.length === 0 || code.length > PROMOTION_CODE_MAX_LENGTH) {
    return null;
  }
  return code;
}

/**
 * Sprawdza, czy koszyk nie ma żadnej pozycji.
 *
 * Args:
 *     cart: Koszyk z odpowiedzi API albo `null`, gdy jeszcze nie wczytano.
 *
 * Returns:
 *     `true` dla braku koszyka albo koszyka bez pozycji.
 */
export function isCartEmpty(cart: Pick<Cart, "items"> | null): boolean {
  return cart === null || cart.items.length === 0;
}

/**
 * Sprawdza, czy promocje obniżają koszyk (wiersz „Rabat” jest wtedy widoczny).
 *
 * Args:
 *     cart: Koszyk z odpowiedzi API.
 *
 * Returns:
 *     `true`, gdy `discountAmount` jest większe od zera.
 */
export function hasCartDiscount(cart: Pick<Cart, "discountAmount">): boolean {
  return cart.discountAmount.amount > 0;
}

/**
 * Sprawdza, czy kupon obniża kwotę do zapłaty (wiersz „Kupon” jest wtedy widoczny).
 *
 * Args:
 *     cart: Koszyk z odpowiedzi API.
 *
 * Returns:
 *     `true`, gdy `couponAmount` jest większe od zera.
 */
export function hasCartCouponAmount(cart: Pick<Cart, "couponAmount">): boolean {
  return cart.couponAmount.amount > 0;
}

/**
 * Składa opis wariantu w wierszu koszyka: kolor kruszcu, potem rozmiar albo długość.
 *
 * Pusty rozmiar i pusta długość są pomijane (wyrób bez rozmiaru ma samą długość,
 * a wyrób bez długości samą liczbę).
 *
 * Args:
 *     metalLabel: Przetłumaczona nazwa koloru kruszcu.
 *     variant: Rozmiar pierścionka i długość w centymetrach z wariantu.
 *
 * Returns:
 *     Tekst w stylu „Żółte złoto, 17” albo „Białe złoto, 45 cm”.
 */
export function formatCartVariantSpec(
  metalLabel: string,
  variant: { size: string; length: string },
): string {
  const sizeLabel = variant.size
    ? variant.size
    : variant.length
      ? `${variant.length} cm`
      : null;
  return [metalLabel, sizeLabel].filter(Boolean).join(", ");
}

/**
 * Buduje klucz zapytania koszyka w cache TanStack Query.
 *
 * Gość i zalogowany mają osobne wpisy, więc po zalogowaniu nie pokaże się
 * koszyk z tokenu gościa.
 *
 * Args:
 *     isAuthenticated: Czy użytkownik jest zalogowany.
 *     currency: Waluta cen koszyka, jeśli inna niż domyślna.
 *
 * Returns:
 *     Krotka klucza używana przez hooki koszyka.
 */
export function cartQueryKey(isAuthenticated: boolean, currency?: string) {
  return [
    "cart",
    isAuthenticated ? "customer" : "guest",
    currency ?? "default",
  ] as const;
}
