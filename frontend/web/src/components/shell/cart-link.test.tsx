import { describe, expect, test } from "bun:test";

const { CartLink } = await import("./cart-link");
const { renderShell } = await import("./test-utils");

describe("CartLink", () => {
  test("renders link to Polish cart route with accessible label", () => {
    const html = renderShell(<CartLink />, "pl");

    expect(html).toContain('href="/pl/cart"');
    expect(html).toContain('aria-label="Koszyk"');
    expect(html).toContain("border-border");
    expect(html).not.toContain('aria-current="page"');
  });

  test("renders English label and route", () => {
    const html = renderShell(<CartLink />, "en");

    expect(html).toContain('href="/en/cart"');
    expect(html).toContain('aria-label="Cart"');
  });
});
