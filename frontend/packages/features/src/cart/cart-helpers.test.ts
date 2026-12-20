import { describe, expect, test } from "bun:test";

import {
  CART_MAX_QUANTITY,
  CART_MIN_QUANTITY,
  canDecreaseCartQuantity,
  canIncreaseCartQuantity,
  cartQueryKey,
  clampCartQuantity,
  formatCartVariantSpec,
  hasCartCouponAmount,
  hasCartDiscount,
  isCartEmpty,
  normalizePromotionCode,
} from "./cart-helpers";

const money = (amount: number) => ({ amount, currency: "PLN" });

describe("clampCartQuantity", () => {
  test("keeps the quantity inside the cart limit", () => {
    expect(clampCartQuantity(5, 1)).toBe(CART_MAX_QUANTITY);
    expect(clampCartQuantity(1, -1)).toBe(CART_MIN_QUANTITY);
    expect(clampCartQuantity(2, 1)).toBe(3);
  });
});

describe("quantity bounds", () => {
  test("decrease is inactive at one piece", () => {
    expect(canDecreaseCartQuantity(1)).toBe(false);
    expect(canDecreaseCartQuantity(2)).toBe(true);
  });

  test("increase is inactive at the limit", () => {
    expect(canIncreaseCartQuantity(CART_MAX_QUANTITY)).toBe(false);
    expect(canIncreaseCartQuantity(CART_MAX_QUANTITY - 1)).toBe(true);
  });
});

describe("normalizePromotionCode", () => {
  test("trims spaces and uppercases the code", () => {
    expect(normalizePromotionCode("  lato2026 ")).toBe("LATO2026");
  });

  test("rejects blank input", () => {
    expect(normalizePromotionCode("   ")).toBeNull();
  });

  test("rejects codes longer than the API limit", () => {
    expect(normalizePromotionCode("A".repeat(33))).toBeNull();
    expect(normalizePromotionCode("A".repeat(32))).toBe("A".repeat(32));
  });
});

describe("cart summary helpers", () => {
  test("a missing cart or a cart without items is empty", () => {
    expect(isCartEmpty(null)).toBe(true);
    expect(isCartEmpty({ items: [] })).toBe(true);
  });

  test("discount row appears only for a positive discount", () => {
    expect(hasCartDiscount({ discountAmount: money(0) })).toBe(false);
    expect(hasCartDiscount({ discountAmount: money(1200) })).toBe(true);
  });

  test("coupon row appears only for a positive coupon amount", () => {
    expect(hasCartCouponAmount({ couponAmount: money(0) })).toBe(false);
    expect(hasCartCouponAmount({ couponAmount: money(500) })).toBe(true);
  });
});

describe("formatCartVariantSpec", () => {
  test("joins metal with ring size", () => {
    expect(
      formatCartVariantSpec("Żółte złoto", { size: "17", length: "" }),
    ).toBe("Żółte złoto, 17");
  });

  test("joins metal with length in centimetres when there is no size", () => {
    expect(
      formatCartVariantSpec("Białe złoto", { size: "", length: "45" }),
    ).toBe("Białe złoto, 45 cm");
  });

  test("returns only the metal when neither size nor length is set", () => {
    expect(formatCartVariantSpec("Dwukolorowe", { size: "", length: "" })).toBe(
      "Dwukolorowe",
    );
  });
});

describe("cartQueryKey", () => {
  test("guest and customer carts live under different keys", () => {
    expect(cartQueryKey(true, "PLN")).toEqual(["cart", "customer", "PLN"]);
    expect(cartQueryKey(false)).toEqual(["cart", "guest", "default"]);
    expect(cartQueryKey(true)).not.toEqual(cartQueryKey(false));
  });
});
