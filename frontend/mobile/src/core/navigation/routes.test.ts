import { describe, expect, test } from "bun:test";
import { routes } from "./routes";

describe("mobile navigation routes", () => {
  test("defines catalog routes correctly", () => {
    expect(routes.index).toBe("/");
    expect(routes.account).toBe("/account");
    expect(routes.products).toBe("/products");
    expect(routes.menu).toBe("/menu");
    expect(routes.categoryProducts("kolczyki")).toBe(
      "/products?category=kolczyki",
    );
    expect(routes.productDetail("gold-ring")).toBe("/products/gold-ring");
  });
});
