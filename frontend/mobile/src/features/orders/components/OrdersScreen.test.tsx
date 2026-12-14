import { beforeEach, describe, expect, mock, test } from "bun:test";
import { renderToString } from "react-dom/server";
import type {
  Order,
  OrderStatusEnum,
} from "@olivin/api/generated/apps/schemas";
import { AppIntlProvider } from "@core/i18n";

const actualOrders = await import("@olivin/features/orders");

let mockOrdersState: {
  data: { pages: { results: Order[] }[] } | undefined;
  isPending: boolean;
  isError: boolean;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  fetchNextPage: () => void;
  refetch: () => void;
} = {
  data: undefined,
  isPending: false,
  isError: false,
  hasNextPage: false,
  isFetchingNextPage: false,
  fetchNextPage: () => {},
  refetch: () => {},
};

mock.module("@olivin/features/orders", () => ({
  ...actualOrders,
  useOrdersInfinite: () => mockOrdersState,
}));

// NativeWind ładuje react-native-css-interop, którego bun test nie daje się załadować; motyw dostaje stałą wartość.
mock.module("nativewind", () => ({
  useColorScheme: () => ({ colorScheme: "dark" }),
  colorScheme: { set: () => {}, get: () => "dark" },
}));

// @ui/primitives/Button ciągnie @rn-primitives/slot, którego plik .mjs ma JSX; bun test go nie przetworzy.
mock.module("@ui/primitives/Button", () => ({
  Button: ({ children }: { children: string }) => children,
}));

// Ikona ciągnie expo-font → expo-modules-core (natywne moduły, `__DEV__`); nie wpływa na asercje.
mock.module("@expo/vector-icons/Ionicons", () => ({
  default: () => null,
}));

mock.module("expo-router", () => ({
  useRouter: () => ({
    push: () => {},
    back: () => {},
  }),
}));

mock.module("@core/auth/auth.provider", () => ({
  useAuthContext: () => ({
    isAuthenticated: true,
    isChecking: false,
  }),
}));

const { OrdersScreen } = await import("./OrdersScreen");

function makeOrder(
  number: string,
  status: OrderStatusEnum,
  pieces = 1,
  amount = 245000,
): Order {
  return {
    id: `id-${number}`,
    number,
    status,
    createdAt: "2026-12-10T10:00:00Z",
    items: [{ quantity: pieces }],
    total: { amount, currency: "PLN" },
  } as unknown as Order;
}

describe("OrdersScreen", () => {
  beforeEach(() => {
    mockOrdersState = {
      data: undefined,
      isPending: false,
      isError: false,
      hasNextPage: false,
      isFetchingNextPage: false,
      fetchNextPage: () => {},
      refetch: () => {},
    };
  });

  test("renders header and empty state in Polish", () => {
    const html = renderToString(
      <AppIntlProvider initialLocale="pl">
        <OrdersScreen />
      </AppIntlProvider>,
    );

    expect(html).toContain("Konto");
    expect(html).toContain("Twoje zamówienia");
    expect(html).toContain("Nie masz jeszcze zamówień");
    expect(html).toContain("Kontynuuj zakupy");
  });

  test("renders loading skeleton instead of empty state while pending", () => {
    mockOrdersState.isPending = true;

    const html = renderToString(
      <AppIntlProvider initialLocale="pl">
        <OrdersScreen />
      </AppIntlProvider>,
    );

    expect(html).toContain("Wczytywanie zamówień");
    expect(html).not.toContain("Nie masz jeszcze zamówień");
  });

  test("renders error state with retry action in English", () => {
    mockOrdersState.isError = true;

    const html = renderToString(
      <AppIntlProvider initialLocale="en">
        <OrdersScreen />
      </AppIntlProvider>,
    );

    expect(html).toContain("Could not load orders.");
    expect(html).toContain("Try again");
  });

  test("renders order rows with number, pieces, total and details action", () => {
    mockOrdersState.data = {
      pages: [
        {
          results: [
            makeOrder("OLV-1001", "in_production", 2, 245000),
            makeOrder("OLV-1002", "shipped", 1, 99000),
          ],
        },
      ],
    };

    const html = renderToString(
      <AppIntlProvider initialLocale="pl">
        <OrdersScreen />
      </AppIntlProvider>,
    );

    expect(html).toContain("Zamówienie OLV-1001");
    expect(html).toContain("W produkcji");
    expect(html).toContain("2 produkty");
    expect(html).toContain("2450,00");
    expect(html).toContain("Zamówienie OLV-1002");
    expect(html).toContain("Wysłane");
    expect(html).toContain("1 produkt");
    expect(html).toContain("Szczegóły");
  });
});
