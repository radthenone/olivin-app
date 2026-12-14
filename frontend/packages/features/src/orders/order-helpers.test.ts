import { describe, expect, test } from "bun:test";

import {
  countOrderPieces,
  formatOrderDate,
  orderStatusRole,
} from "./order-helpers";

describe("orderStatusRole", () => {
  test("grupuje osiem statusów w cztery role kolorów", () => {
    expect(orderStatusRole("pending")).toBe("status-info");
    expect(orderStatusRole("paid")).toBe("status-info");
    expect(orderStatusRole("in_production")).toBe("status-info");
    expect(orderStatusRole("packed")).toBe("status-info");
    expect(orderStatusRole("shipped")).toBe("status-ship");
    expect(orderStatusRole("delivered")).toBe("status-ok");
    expect(orderStatusRole("cancelled")).toBe("muted");
    expect(orderStatusRole("returned")).toBe("muted");
  });
});

describe("countOrderPieces", () => {
  test("sumuje ilości pozycji, także para liczy się jako jedna sztuka", () => {
    const items = [{ quantity: 1 }, { quantity: 2 }] as const;

    expect(countOrderPieces(items)).toBe(3);
  });

  test("zwraca zero dla zamówienia bez pozycji", () => {
    expect(countOrderPieces([])).toBe(0);
  });
});

describe("formatOrderDate", () => {
  test("formatuje datę złożenia według języka", () => {
    expect(formatOrderDate("2026-12-10T12:00:00Z", "en")).toBe("Dec 10, 2026");
  });
});
