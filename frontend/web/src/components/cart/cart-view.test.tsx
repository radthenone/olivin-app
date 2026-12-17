import { beforeEach, describe, expect, mock, test } from "bun:test";
import type { Cart } from "@olivin/api/generated/apps/schemas";
import { formatMoney } from "@olivin/money";

import type { CartContentProps } from "./cart-content";
import {
  makeCart,
  makeCartItem,
  makeRingVariant,
  pln,
} from "./cart-test-fixtures";

const actualAuth = await import("@olivin/features/auth");
const actualCart = await import("@olivin/features/cart");
const actualContent = await import("./cart-content");
// Zapamiętane przed mockiem: po `mock.module` `actualContent.CartContent` wskazuje już na mock i wywołanie zapętliłoby się.
const RealCartContent = actualContent.CartContent;

interface CartQuery {
  cart: Cart | null;
  isLoading: boolean;
  isError: boolean;
  refetch: () => Promise<void>;
}

let mockSession = { isAuthenticated: true, isChecking: false };

let mockCartQuery: CartQuery = {
  cart: null,
  isLoading: false,
  isError: false,
  refetch: async () => {},
};

// Koszyk, który zwróci następna mutacja (odpowiedź API).
let mutationResponse: Cart | null = null;
let lastCartParams: { currency?: string } | null = null;
let lastMutationParams: { currency?: string } | null = null;
let changeQuantityCalls: { itemId: string; quantity: number }[] = [];
let removedItemIds: string[] = [];
// Ostatnie propsy `CartContent`: dzięki nim handlery da się wywołać bez DOM.
let lastContentProps: CartContentProps | null = null;

mock.module("@olivin/features/auth", () => ({
  ...actualAuth,
  useSession: () => mockSession,
}));

mock.module("@olivin/features/cart", () => ({
  ...actualCart,
  useCart: (params: { currency?: string }) => {
    lastCartParams = params;
    return mockCartQuery;
  },
  useCartMutations: (params: { currency?: string }) => {
    lastMutationParams = params;
    // Jak `storeCartResponse` w cache: odpowiedź mutacji zastępuje koszyk.
    const storeResponse = async () => {
      mockCartQuery = { ...mockCartQuery, cart: mutationResponse };
      return mutationResponse as Cart;
    };
    return {
      changeQuantity: async (args: { itemId: string; quantity: number }) => {
        changeQuantityCalls.push(args);
        return storeResponse();
      },
      removeItem: async (itemId: string) => {
        removedItemIds.push(itemId);
        return storeResponse();
      },
      applyPromotion: async () => storeResponse(),
      isItemPending: false,
      isPromotionPending: false,
    };
  },
}));

mock.module("./cart-content", () => ({
  ...actualContent,
  CartContent: (props: CartContentProps) => {
    lastContentProps = props;
    return RealCartContent(props);
  },
}));

const { CartView } = await import("./cart-view");
const { renderShell } = await import("../shell/test-utils");

describe("CartView", () => {
  beforeEach(() => {
    mockSession = { isAuthenticated: true, isChecking: false };
    mockCartQuery = {
      cart: null,
      isLoading: false,
      isError: false,
      refetch: async () => {},
    };
    mutationResponse = null;
    lastCartParams = null;
    lastMutationParams = null;
    changeQuantityCalls = [];
    removedItemIds = [];
    lastContentProps = null;
  });

  test("renders the busy skeleton while the cart loads", () => {
    mockCartQuery.isLoading = true;

    const html = renderShell(<CartView currency="PLN" />, "pl");

    expect(html).toContain('aria-busy="true"');
    expect(html).not.toContain("Razem");
  });

  test("renders the empty cart with a link back to the catalogue", () => {
    mockCartQuery.cart = makeCart({ items: [] });

    const html = renderShell(<CartView currency="PLN" />, "pl");

    expect(html).toContain("Twój koszyk jest pusty");
    expect(html).toContain('href="/pl/products"');
  });

  test("renders line items and the total from the cart", () => {
    const cart = makeCart({ items: [makeCartItem()], total: pln(150000) });
    mockCartQuery.cart = cart;

    const html = renderShell(<CartView currency="PLN" />, "pl");

    expect(html).toContain("Pierścionek Lumen");
    expect(html).toContain("Razem");
    expect(html).toContain(formatMoney(cart.total, "pl"));
  });

  test("passes the delivery currency to the cart query and its mutations", () => {
    mockCartQuery.cart = makeCart();

    renderShell(<CartView currency="EUR" />, "pl");

    expect(lastCartParams?.currency).toBe("EUR");
    expect(lastMutationParams?.currency).toBe("EUR");
  });

  test("replaces the cart with the response of a quantity change", async () => {
    mockCartQuery.cart = makeCart({
      items: [makeCartItem()],
      total: pln(150000),
    });
    mutationResponse = makeCart({
      items: [makeCartItem({ quantity: 2, lineTotal: pln(300000) })],
      total: pln(300000),
    });
    const before = renderShell(<CartView currency="PLN" />, "pl");
    expect(before).not.toContain(formatMoney(pln(300000), "pl"));

    await lastContentProps?.onChangeQuantity("item-ring", 2);
    const after = renderShell(<CartView currency="PLN" />, "pl");

    expect(changeQuantityCalls).toEqual([{ itemId: "item-ring", quantity: 2 }]);
    expect(after).toContain(formatMoney(pln(300000), "pl"));
  });

  test("drops the removed line and shows the new total from the remove response", async () => {
    const kept = makeCartItem();
    const removed = makeCartItem({
      id: "item-band",
      variant: makeRingVariant({
        productName: "Obrączka Aura",
        productSlug: "obraczka-aura",
        sku: "BAND-17-YG",
      }),
    });
    mockCartQuery.cart = makeCart({
      items: [kept, removed],
      total: pln(300000),
    });
    mutationResponse = makeCart({ items: [kept], total: pln(150000) });
    const before = renderShell(<CartView currency="PLN" />, "pl");
    expect(before).toContain("Obrączka Aura");

    await lastContentProps?.onRemove("item-band");
    const after = renderShell(<CartView currency="PLN" />, "pl");

    expect(removedItemIds).toEqual(["item-band"]);
    expect(after).not.toContain("Obrączka Aura");
    expect(after).toContain(formatMoney(pln(150000), "pl"));
    expect(after).not.toContain(formatMoney(pln(300000), "pl"));
  });
});
