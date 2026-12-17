import { describe, expect, test } from "bun:test";
import type { Cart } from "@olivin/api/generated/apps/schemas";

import { GUEST_CART_TOKEN_STORAGE_KEY } from "../favorites/guest-favorites";

import {
  applyPromotionCode,
  changeCartItemQuantity,
  fetchCart,
  removeCartItem,
  type CartApi,
} from "./cart-api";

/** Magazyn klucz–wartość w pamięci, zgodny z `GuestFavoritesStorage`. */
function memoryStorage(initial: Record<string, string> = {}) {
  const store = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
    read: (key: string) => store.get(key),
  };
}

const money = (amount: number) => ({ amount, currency: "PLN" });

function makeCart(overrides: Partial<Cart> = {}): Cart {
  return {
    cartToken: null,
    items: [],
    itemCount: 0,
    subtotal: money(0),
    discountAmount: money(0),
    couponAmount: money(0),
    total: money(0),
    promotionCode: null,
    couponCode: null,
    ...overrides,
  };
}

interface Call {
  name: string;
  args: unknown[];
}

/**
 * Atrapa API koszyka: zapisuje wywołania i zwraca gotową odpowiedź.
 *
 * Args:
 *     response: Koszyk zwracany przez każde wywołanie.
 */
function fakeCartApi(response: Cart) {
  const calls: Call[] = [];
  const record =
    (name: string) =>
    async (...args: unknown[]) => {
      calls.push({ name, args });
      return { data: response, status: 200, headers: new Headers() };
    };
  const api = {
    cartRetrieve: record("cartRetrieve"),
    cartItemsPartialUpdate: record("cartItemsPartialUpdate"),
    cartItemsDestroy: record("cartItemsDestroy"),
    cartPromotionCodeCreate: record("cartPromotionCodeCreate"),
  } as unknown as CartApi;
  return { api, calls };
}

function requestHeaders(call: Call): unknown {
  const options = call.args[call.args.length - 1] as RequestInit | undefined;
  return options?.headers;
}

describe("fetchCart", () => {
  test("guest request sends the stored cart token and keeps the fresh one", async () => {
    const storage = memoryStorage({
      [GUEST_CART_TOKEN_STORAGE_KEY]: "old-token",
    });
    const { api, calls } = fakeCartApi(makeCart({ cartToken: "new-token" }));

    const cart = await fetchCart(
      { currency: "EUR" },
      { isAuthenticated: false, guestStorage: storage },
      api,
    );

    expect(cart.cartToken).toBe("new-token");
    expect(requestHeaders(calls[0])).toEqual({ "X-Cart-Token": "old-token" });
    expect(storage.read(GUEST_CART_TOKEN_STORAGE_KEY)).toBe("new-token");
  });

  test("customer request sends no token and leaves guest storage alone", async () => {
    const storage = memoryStorage({
      [GUEST_CART_TOKEN_STORAGE_KEY]: "guest-token",
    });
    const { api, calls } = fakeCartApi(makeCart({ cartToken: null }));

    await fetchCart({}, { isAuthenticated: true, guestStorage: storage }, api);

    expect(requestHeaders(calls[0])).toBeUndefined();
    expect(storage.read(GUEST_CART_TOKEN_STORAGE_KEY)).toBe("guest-token");
  });

  test("guest without a stored token gets the token from the response", async () => {
    const storage = memoryStorage();
    const { api, calls } = fakeCartApi(makeCart({ cartToken: "fresh" }));

    await fetchCart({}, { isAuthenticated: false, guestStorage: storage }, api);

    expect(requestHeaders(calls[0])).toBeUndefined();
    expect(storage.read(GUEST_CART_TOKEN_STORAGE_KEY)).toBe("fresh");
  });
});

describe("changeCartItemQuantity", () => {
  test("sends the new quantity for the given item and returns the whole cart", async () => {
    const cart = makeCart({ itemCount: 2 });
    const { api, calls } = fakeCartApi(cart);

    const result = await changeCartItemQuantity(
      "item-7",
      3,
      { isAuthenticated: true },
      api,
    );

    expect(result).toBe(cart);
    expect(calls[0].name).toBe("cartItemsPartialUpdate");
    expect(calls[0].args[0]).toBe("item-7");
    expect(calls[0].args[1]).toEqual({ quantity: 3 });
  });

  test("guest request carries the cart token header", async () => {
    const storage = memoryStorage({
      [GUEST_CART_TOKEN_STORAGE_KEY]: "guest-token",
    });
    const { api, calls } = fakeCartApi(makeCart());

    await changeCartItemQuantity(
      "item-1",
      0,
      { isAuthenticated: false, guestStorage: storage },
      api,
    );

    expect(requestHeaders(calls[0])).toEqual({
      "X-Cart-Token": "guest-token",
    });
  });
});

describe("removeCartItem", () => {
  test("deletes the item by id", async () => {
    const { api, calls } = fakeCartApi(makeCart());

    await removeCartItem("item-9", { isAuthenticated: true }, api);

    expect(calls[0].name).toBe("cartItemsDestroy");
    expect(calls[0].args[0]).toBe("item-9");
  });
});

describe("applyPromotionCode", () => {
  test("sends the normalised code", async () => {
    const { api, calls } = fakeCartApi(makeCart());

    await applyPromotionCode("  lato2026 ", { isAuthenticated: true }, api);

    expect(calls[0].name).toBe("cartPromotionCodeCreate");
    expect(calls[0].args[0]).toEqual({ code: "LATO2026" });
  });

  test("blank code is rejected before any request", async () => {
    const { api, calls } = fakeCartApi(makeCart());

    await expect(
      applyPromotionCode("   ", { isAuthenticated: true }, api),
    ).rejects.toBeInstanceOf(RangeError);
    expect(calls).toHaveLength(0);
  });
});
