import { describe, expect, test } from "bun:test";
import type { Promotion } from "@olivin/api/generated/apps/schemas";

import { getCollectionPromotionPercent } from "./collection-promotion";

function makePromotion(overrides: Partial<Promotion> = {}): Promotion {
  return {
    id: "promo-1",
    name: "Promocja",
    kind: "percent",
    value: 15,
    currency: "PLN",
    wholeCatalog: false,
    products: [],
    collections: ["col-1"],
    categories: [],
    startsAt: "2026-01-01T00:00:00Z",
    endsAt: null,
    minCartValue: null,
    requiresPremium: false,
    ...overrides,
  };
}

describe("getCollectionPromotionPercent", () => {
  test("returns the discount percent for a matching percent promotion", () => {
    const promotions = [makePromotion({ value: 20 })];

    expect(getCollectionPromotionPercent("col-1", promotions)).toBe(20);
  });

  test("ignores amount promotions", () => {
    const promotions = [makePromotion({ kind: "amount", value: 5000 })];

    expect(getCollectionPromotionPercent("col-1", promotions)).toBeNull();
  });

  test("ignores promotions requiring premium", () => {
    const promotions = [makePromotion({ requiresPremium: true, value: 25 })];

    expect(getCollectionPromotionPercent("col-1", promotions)).toBeNull();
  });

  test("ignores promotions with a minimum cart value", () => {
    const promotions = [
      makePromotion({
        minCartValue: { amount: 20000, currency: "PLN" },
        value: 20,
      }),
    ];

    expect(getCollectionPromotionPercent("col-1", promotions)).toBeNull();
  });

  test("ignores promotions for other collections or whole catalog without collection id", () => {
    const promotions = [
      makePromotion({ collections: ["col-2"], value: 10 }),
      makePromotion({ wholeCatalog: true, collections: [], value: 30 }),
    ];

    expect(getCollectionPromotionPercent("col-1", promotions)).toBeNull();
  });

  test("returns the highest discount when multiple promotions match", () => {
    const promotions = [
      makePromotion({ id: "promo-1", value: 10 }),
      makePromotion({ id: "promo-2", value: 30 }),
      makePromotion({ id: "promo-3", value: 20 }),
    ];

    expect(getCollectionPromotionPercent("col-1", promotions)).toBe(30);
  });

  test("returns null for an empty promotion list", () => {
    expect(getCollectionPromotionPercent("col-1", [])).toBeNull();
  });
});
