import { describe, expect, test } from "bun:test";
import type { ordersList } from "@olivin/api/generated/apps/orders/orders";
import type { PaginatedOrderList } from "@olivin/api/generated/apps/schemas";

import { fetchOrdersPage, nextOrdersPageParam } from "./use-orders";

function makePage(next: string | null): PaginatedOrderList {
  return { count: 30, next, previous: null, results: [] };
}

describe("fetchOrdersPage", () => {
  test("pobiera żądaną stronę z sygnałem przerwania", async () => {
    const calls: Array<{ params: unknown; options: unknown }> = [];
    const fakeList = (async (params: unknown, options: unknown) => {
      calls.push({ params, options });
      return { data: makePage(null), status: 200, headers: new Headers() };
    }) as unknown as typeof ordersList;
    const controller = new AbortController();

    await fetchOrdersPage(2, controller.signal, fakeList);

    expect(calls).toEqual([
      { params: { page: 2 }, options: { signal: controller.signal } },
    ]);
  });
});

describe("nextOrdersPageParam", () => {
  test("wskazuje stronę po ostatniej wczytanej, gdy API ma kolejną", () => {
    expect(
      nextOrdersPageParam(makePage("/orders/?page=2"), [
        makePage("/orders/?page=2"),
      ]),
    ).toBe(2);
    expect(
      nextOrdersPageParam(makePage("/orders/?page=3"), [
        makePage("/orders/?page=2"),
        makePage("/orders/?page=3"),
      ]),
    ).toBe(3);
  });

  test("zwraca undefined na ostatniej stronie", () => {
    expect(
      nextOrdersPageParam(makePage(null), [makePage(null)]),
    ).toBeUndefined();
  });
});
