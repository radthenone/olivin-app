import { beforeEach, describe, expect, mock, test } from "bun:test";

const actualNavigation = await import("next/navigation");

let mockPathname = "/pl";

mock.module("next/navigation", () => ({
  ...actualNavigation,
  usePathname: () => mockPathname,
}));

const { FavoritesLink } = await import("./favorites-link");
const { renderShell } = await import("./test-utils");

describe("FavoritesLink", () => {
  beforeEach(() => {
    mockPathname = "/pl";
  });

  test("renders link to Polish favorites route with accessible label", () => {
    const html = renderShell(<FavoritesLink />, "pl");

    expect(html).toContain('href="/pl/favorites"');
    expect(html).toContain('aria-label="Ulubione"');
    expect(html).toContain("border-border");
    expect(html).not.toContain('aria-current="page"');
  });

  test("marks link as current page with highlight when on favorites route", () => {
    mockPathname = "/en/favorites";

    const html = renderShell(<FavoritesLink />, "en");

    expect(html).toContain('href="/en/favorites"');
    expect(html).toContain('aria-label="Favourites"');
    expect(html).toContain('aria-current="page"');
    expect(html).toContain("text-highlight");
  });
});
