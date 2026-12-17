import { beforeEach, describe, expect, mock, test } from "bun:test";
import { renderToString } from "react-dom/server";
import type { Cart, CartItem } from "@olivin/api/generated/apps/schemas";
import { formatMoney } from "@olivin/money";
import { AppIntlProvider } from "@core/i18n";

import type { CartContentProps } from "./CartContent";

const actualCart = await import("@olivin/features/cart");
const actualDelivery =
  await import("@features/delivery-country/use-delivery-country");
const actualContent = await import("./CartContent");
// Zapamiętane przed mockiem: po `mock.module` `actualContent.CartContent` wskazuje już na mock i wywołanie zapętliłoby się.
const RealCartContent = actualContent.CartContent;

/** Wartości pustego rozmiaru i długości: API zwraca je dla wyrobu bez nich. */
const EMPTY_SIZE = "" as unknown as CartItem["variant"]["size"];
const EMPTY_LENGTH = "" as unknown as CartItem["variant"]["length"];

const pln = (amount: number) => ({ amount, currency: "PLN" });

interface CartQuery {
  cart: Cart | null;
  isLoading: boolean;
  isError: boolean;
  refetch: () => Promise<void>;
}

let mockCartQuery: CartQuery = {
  cart: null,
  isLoading: false,
  isError: false,
  refetch: async () => {},
};

let mockCurrency: "PLN" | "EUR" = "PLN";
// Koszyk, który zwróci następna mutacja (odpowiedź API).
let mutationResponse: Cart | null = null;
let lastCartParams: { currency?: string } | null = null;
let lastMutationParams: { currency?: string } | null = null;
let changeQuantityCalls: { itemId: string; quantity: number }[] = [];
let removedItemIds: string[] = [];
// Ostatnie propsy `CartContent`: dzięki nim handlery da się wywołać bez renderu interaktywnego.
let lastContentProps: CartContentProps | null = null;

// Jak w ekranach favorites i orders: ekran korzysta tylko z `useAuthContext`.
mock.module("@core/auth/auth.provider", () => ({
  useAuthContext: () => ({
    isAuthenticated: true,
    isChecking: false,
  }),
}));

// NativeWind ładuje react-native-css-interop, którego bun test nie daje się załadować; motyw dostaje stałą wartość.
mock.module("nativewind", () => ({
  useColorScheme: () => ({ colorScheme: "dark" }),
  colorScheme: { set: () => {}, get: () => "dark" },
}));

// Ikona ciągnie expo-font → expo-modules-core (natywne moduły, `__DEV__`); nie wpływa na asercje.
mock.module("@expo/vector-icons/Ionicons", () => ({
  default: () => null,
}));

mock.module("expo-router", () => ({
  useRouter: () => ({
    push: () => {},
    back: () => {},
    replace: () => {},
    canGoBack: () => true,
  }),
}));

mock.module("@features/delivery-country/use-delivery-country", () => ({
  ...actualDelivery,
  useDeliveryCountry: () => ({
    country: "PL",
    currency: mockCurrency,
    setCountry: () => {},
  }),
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

mock.module("./CartContent", () => ({
  ...actualContent,
  CartContent: (props: CartContentProps) => {
    lastContentProps = props;
    return RealCartContent(props);
  },
}));

const { CartScreen } = await import("./CartScreen");

function makeItem(overrides: Partial<CartItem> = {}): CartItem {
  return {
    id: "item-ring",
    variant: {
      id: "variant-ring",
      sku: "RING-17-YG",
      productName: "Pierścionek Lumen",
      productSlug: "pierscionek-lumen",
      metalColor: "yellow",
      size: "17",
      length: EMPTY_LENGTH,
      isMadeToOrder: false,
      thumbnailUrl: null,
    },
    quantity: 1,
    engravingText: "",
    secondSize: EMPTY_SIZE,
    secondEngravingText: "",
    isPair: false,
    unitPrice: pln(150000),
    goodsPrice: pln(150000),
    engravingPrice: pln(0),
    lineTotal: pln(150000),
    ...overrides,
  };
}

function makeCart(overrides: Partial<Cart> = {}): Cart {
  const items = overrides.items ?? [makeItem()];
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

function renderScreen() {
  return renderToString(
    <AppIntlProvider initialLocale="pl">
      <CartScreen />
    </AppIntlProvider>,
  );
}

describe("CartScreen", () => {
  beforeEach(() => {
    mockCurrency = "PLN";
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

    const html = renderScreen();

    expect(html).toContain('aria-busy="true"');
    expect(html).not.toContain("Razem");
  });

  test("renders the empty cart", () => {
    mockCartQuery.cart = makeCart({ items: [] });

    const html = renderScreen();

    expect(html).toContain("Twój koszyk jest pusty");
  });

  test("renders line items and the total from the cart", () => {
    const cart = makeCart({ items: [makeItem()], total: pln(150000) });
    mockCartQuery.cart = cart;

    const html = renderScreen();

    expect(html).toContain("Pierścionek Lumen");
    expect(html).toContain("Razem");
    expect(html).toContain(formatMoney(cart.total, "pl"));
  });

  test("passes the delivery currency to the cart query and its mutations", () => {
    mockCurrency = "EUR";
    mockCartQuery.cart = makeCart();

    renderScreen();

    expect(lastCartParams?.currency).toBe("EUR");
    expect(lastMutationParams?.currency).toBe("EUR");
  });

  test("replaces the cart with the response of a quantity change", async () => {
    mockCartQuery.cart = makeCart({ items: [makeItem()], total: pln(150000) });
    mutationResponse = makeCart({
      items: [makeItem({ quantity: 2, lineTotal: pln(300000) })],
      total: pln(300000),
    });
    const before = renderScreen();
    expect(before).not.toContain(formatMoney(pln(300000), "pl"));

    await lastContentProps?.onChangeQuantity("item-ring", 2);
    const after = renderScreen();

    expect(changeQuantityCalls).toEqual([{ itemId: "item-ring", quantity: 2 }]);
    expect(after).toContain(formatMoney(pln(300000), "pl"));
  });

  test("drops the removed line and shows the new total from the remove response", async () => {
    const kept = makeItem();
    const removed = makeItem({
      id: "item-band",
      variant: {
        ...makeItem().variant,
        id: "variant-band",
        productName: "Obrączka Aura",
        productSlug: "obraczka-aura",
        sku: "BAND-17-YG",
      },
    });
    mockCartQuery.cart = makeCart({
      items: [kept, removed],
      total: pln(300000),
    });
    mutationResponse = makeCart({ items: [kept], total: pln(150000) });
    const before = renderScreen();
    expect(before).toContain("Obrączka Aura");

    await lastContentProps?.onRemove("item-band");
    const after = renderScreen();

    expect(removedItemIds).toEqual(["item-band"]);
    expect(after).not.toContain("Obrączka Aura");
    expect(after).toContain(formatMoney(pln(150000), "pl"));
    expect(after).not.toContain(formatMoney(pln(300000), "pl"));
  });
});
