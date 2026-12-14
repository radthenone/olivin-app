import { beforeEach, describe, expect, mock, test } from "bun:test";
import { ApiError } from "@olivin/api";
import type {
  Order,
  OrderStatusEnum,
  PaginatedOrderList,
} from "@olivin/api/generated/apps/schemas";
import { formatMoney } from "@olivin/money";

const actualAuth = await import("@olivin/features/auth");
const actualOrders = await import("@olivin/features/orders");

let mockSession = {
  isAuthenticated: true,
  isChecking: false,
};

let mockOrdersState: {
  data?: PaginatedOrderList;
  isPending: boolean;
  isError: boolean;
  error?: unknown;
  refetch: () => Promise<unknown>;
} = {
  data: undefined,
  isPending: false,
  isError: false,
  refetch: async () => {},
};

mock.module("@olivin/features/auth", () => ({
  ...actualAuth,
  useSession: () => mockSession,
}));

mock.module("@olivin/features/orders", () => ({
  ...actualOrders,
  useOrdersPage: () => mockOrdersState,
}));

const { OrdersView, isPageOutOfRange } = await import("./orders-view");
const { renderShell } = await import("../shell/test-utils");

function makeOrder(
  number: string,
  status: OrderStatusEnum,
  quantity: number,
  totalAmount: number,
): Order {
  return {
    id: `id-${number}`,
    number,
    status,
    deliveredAt: null,
    email: "klient@example.com",
    recipientName: "Anna Nowak",
    street: "Złota 1",
    street2: "",
    city: "Warszawa",
    postalCode: "00-001",
    country: "PL",
    shippingMethodName: "Kurier",
    currency: "PLN",
    exchangeRate: "1",
    termsVersion: "1",
    invoiceRequested: false,
    items: [{ quantity }] as unknown as Order["items"],
    shipments: [],
    goodsTotal: { amount: totalAmount, currency: "PLN" },
    shippingCost: { amount: 0, currency: "PLN" },
    discountAmount: { amount: 0, currency: "PLN" },
    couponAmount: { amount: 0, currency: "PLN" },
    total: { amount: totalAmount, currency: "PLN" },
    createdAt: "2026-12-10T12:00:00Z",
  };
}

function makePage(
  results: Order[],
  count: number,
  next: string | null = null,
): PaginatedOrderList {
  return { count, next, previous: null, results };
}

function makeApiError(status: number): ApiError {
  return new ApiError({
    status,
    data: null,
    headers: new Headers(),
    config: { url: "/orders/" },
  });
}

describe("OrdersView", () => {
  beforeEach(() => {
    mockSession = { isAuthenticated: true, isChecking: false };
    mockOrdersState = {
      data: undefined,
      isPending: false,
      isError: false,
      refetch: async () => {},
    };
  });

  test("renders header, numbers, status labels, pieces and totals in Polish", () => {
    mockOrdersState.data = makePage(
      [
        makeOrder("OLV-1001", "shipped", 2, 245000),
        makeOrder("OLV-1002", "pending", 1, 99000),
      ],
      2,
    );

    const html = renderShell(<OrdersView page={1} />, "pl");

    expect(html).toContain("Konto");
    expect(html).toContain("Twoje zamówienia");
    expect(html).toContain("Zamówienie OLV-1001");
    expect(html).toContain("Wysłane");
    expect(html).toContain("Oczekuje na zapłatę");
    expect(html).toContain("2 produkty");
    expect(html).toContain(
      formatMoney({ amount: 245000, currency: "PLN" }, "pl"),
    );
    expect(html).toContain("bg-status-ship-bg");
    expect(html).toContain("bg-status-info-bg");
    expect(html).toContain('href="/pl/orders/OLV-1001"');
  });

  test("renders empty state with link to products", () => {
    mockOrdersState.data = makePage([], 0);

    const html = renderShell(<OrdersView page={1} />, "pl");

    expect(html).toContain("Nie masz jeszcze zamówień");
    expect(html).toContain('href="/pl/products"');
    expect(html).not.toContain("Zamówienie OLV");
  });

  test("renders error state with retry action in English", () => {
    mockOrdersState.isError = true;

    const html = renderShell(<OrdersView page={1} />, "en");

    expect(html).toContain("Could not load orders.");
    expect(html).toContain("Try again");
  });

  test("renders loading skeleton while the session is still checked", () => {
    mockSession = { isAuthenticated: false, isChecking: true };

    const html = renderShell(<OrdersView page={1} />, "pl");

    expect(html).toContain('aria-busy="true"');
  });

  test("renders numbered pagination only when the list has more than one page", () => {
    mockOrdersState.data = makePage(
      [makeOrder("OLV-1001", "paid", 1, 99000)],
      30,
      "/orders/?page=2",
    );

    const multiPage = renderShell(<OrdersView page={1} />, "en");

    expect(multiPage).toContain('href="/en/orders?page=2"');

    mockOrdersState.data = makePage(
      [makeOrder("OLV-1001", "paid", 1, 99000)],
      10,
    );

    const singlePage = renderShell(<OrdersView page={1} />, "en");

    expect(singlePage).not.toContain("page=2");
  });

  test("redirects to the first page instead of an error when the page is past the last one", () => {
    mockOrdersState.isError = true;
    mockOrdersState.error = makeApiError(404);

    let thrown: unknown;
    try {
      renderShell(<OrdersView page={7} />, "pl");
    } catch (error) {
      thrown = error;
    }

    expect(thrown).toMatchObject({
      digest: expect.stringContaining("/pl/orders"),
    });
  });
});

describe("isPageOutOfRange", () => {
  test("is true for a 404 on a page after the first one", () => {
    expect(isPageOutOfRange(makeApiError(404), 3)).toBe(true);
  });

  test("is false for a 404 on the first page, which is a real failure", () => {
    expect(isPageOutOfRange(makeApiError(404), 1)).toBe(false);
  });

  test("is false for other HTTP errors on a later page", () => {
    expect(isPageOutOfRange(makeApiError(500), 3)).toBe(false);
  });

  test("is false for errors that are not API errors", () => {
    expect(isPageOutOfRange(new Error("network down"), 3)).toBe(false);
  });
});
