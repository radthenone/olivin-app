import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { QueryClient } from "@tanstack/react-query";
import type { Cart } from "@olivin/api/generated/apps/schemas";

import { cartQueryKey } from "./cart-helpers";
import { storeCartResponse } from "./use-cart";

/** Koszyk z samą kwotą i walutą; testy sprawdzają tożsamość obiektu, nie kształt. */
function makeCart(currency: string, amount: number): Cart {
  return { items: [], total: { amount, currency } } as unknown as Cart;
}

let queryClient: QueryClient;

beforeEach(() => {
  queryClient = new QueryClient();
});

afterEach(() => {
  queryClient.clear();
});

describe("storeCartResponse", () => {
  test("stores the mutation response under the PLN key", async () => {
    const response = makeCart("PLN", 150000);

    await storeCartResponse(
      queryClient,
      { isAuthenticated: true, currency: "PLN" },
      response,
    );

    expect(queryClient.getQueryData(cartQueryKey(true, "PLN"))).toBe(response);
  });

  test("treats a missing currency as PLN, like the backend", async () => {
    const response = makeCart("PLN", 150000);

    await storeCartResponse(queryClient, { isAuthenticated: false }, response);

    expect(queryClient.getQueryData(cartQueryKey(false))).toBe(response);
  });

  test("invalidates the EUR entry instead of storing the PLN response", async () => {
    const eurKey = cartQueryKey(true, "EUR");
    const plnResponse = makeCart("PLN", 15000);
    queryClient.setQueryData(eurKey, makeCart("EUR", 120));

    await storeCartResponse(
      queryClient,
      { isAuthenticated: true, currency: "EUR" },
      plnResponse,
    );

    expect(queryClient.getQueryData(eurKey)).not.toBe(plnResponse);
    expect(queryClient.getQueryState(eurKey)?.isInvalidated).toBe(true);
  });
});
