import type {
  Cart,
  CartItem,
  CartVariant,
  LengthEnum,
  SizeEnum,
} from "@olivin/api/generated/apps/schemas";

/**
 * Wartość pustego rozmiaru albo długości: API zwraca ją dla wyrobu bez nich,
 * a wygenerowany typ tego nie odzwierciedla (brak `""` w unii).
 */
export const EMPTY_SIZE_VALUE = "" as unknown as SizeEnum;
export const EMPTY_LENGTH_VALUE = "" as unknown as LengthEnum;

/** Kwota w złotych jako para groszy i kodu waluty (ADR 0009). */
export function pln(amount: number) {
  return { amount, currency: "PLN" };
}

/** Wariant pierścionka w żółtym złocie, rozmiar 17. */
export function makeRingVariant(
  overrides: Partial<CartVariant> = {},
): CartVariant {
  return {
    id: "variant-ring",
    sku: "RING-17-YG",
    productName: "Pierścionek Lumen",
    productSlug: "pierscionek-lumen",
    metalColor: "yellow",
    size: "17",
    length: EMPTY_LENGTH_VALUE,
    isMadeToOrder: false,
    thumbnailUrl: "https://cdn.example.com/lumen.webp",
    ...overrides,
  };
}

/** Pozycja koszyka: pierścionek w ilości 1 bez grawerunku. */
export function makeCartItem(overrides: Partial<CartItem> = {}): CartItem {
  return {
    id: "item-ring",
    variant: makeRingVariant(),
    quantity: 1,
    engravingText: "",
    secondSize: EMPTY_SIZE_VALUE,
    secondEngravingText: "",
    isPair: false,
    unitPrice: pln(150000),
    goodsPrice: pln(150000),
    engravingPrice: pln(0),
    lineTotal: pln(150000),
    ...overrides,
  };
}

/** Koszyk gościa z jedną pozycją, bez rabatu i kuponu. */
export function makeCart(overrides: Partial<Cart> = {}): Cart {
  const items = overrides.items ?? [makeCartItem()];
  return {
    cartToken: null,
    items,
    itemCount: items.length,
    subtotal: pln(150000),
    discountAmount: pln(0),
    couponAmount: pln(0),
    total: pln(150000),
    promotionCode: null,
    couponCode: null,
    ...overrides,
  };
}
