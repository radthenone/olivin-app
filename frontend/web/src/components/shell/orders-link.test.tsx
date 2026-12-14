import { beforeEach, describe, expect, mock, test } from "bun:test";

const actualNavigation = await import("next/navigation");

let mockPathname = "/pl";

mock.module("next/navigation", () => ({
  ...actualNavigation,
  usePathname: () => mockPathname,
}));

const { OrdersLink } = await import("./orders-link");
const { renderShell } = await import("./test-utils");

describe("OrdersLink", () => {
  beforeEach(() => {
    mockPathname = "/pl";
  });

  test("renders link to Polish orders route with accessible label", () => {
    const html = renderShell(<OrdersLink />, "pl");

    expect(html).toContain('href="/pl/orders"');
    expect(html).toContain('aria-label="Zamówienia"');
    expect(html).toContain("border-border");
    expect(html).not.toContain('aria-current="page"');
  });

  test("marks link as current page with highlight when on orders route", () => {
    mockPathname = "/en/orders";

    const html = renderShell(<OrdersLink />, "en");

    expect(html).toContain('href="/en/orders"');
    expect(html).toContain('aria-label="Orders"');
    expect(html).toContain('aria-current="page"');
    expect(html).toContain("text-highlight");
  });
});
