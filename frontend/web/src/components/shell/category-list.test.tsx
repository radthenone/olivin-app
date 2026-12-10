import { describe, expect, mock, test } from "bun:test";
import type { Category } from "@olivin/api/generated/apps/schemas";

const actualNavigation = await import("next/navigation");

mock.module("next/navigation", () => ({
  ...actualNavigation,
  usePathname: () => "/pl/categories/rings",
}));

const { CategoryList } = await import("./category-list");
const { renderShell } = await import("./test-utils");

const categories: Category[] = [
  {
    id: "1",
    name: "Pierścionki",
    slug: "rings",
    children: [
      { id: "3", name: "Zaręczynowe", slug: "engagement", children: [] },
    ],
  },
  { id: "2", name: "Naszyjniki", slug: "necklaces", children: [] },
];

/** Grupa kategorii panelu: najwyższy poziom drzewa i aktywna pozycja. */
describe("CategoryList", () => {
  test("links top-level categories and marks the current one", () => {
    const html = renderShell(<CategoryList categories={categories} />);

    expect(html).toContain("Kategorie");
    expect(html).toContain('href="/pl/categories/necklaces"');
    expect(html).toMatch(
      /<a aria-current="page"[^>]*href="\/pl\/categories\/rings"/,
    );
    expect(html.match(/aria-current="page"/g)).toHaveLength(1);
    // Podkategorie nie wchodzą do panelu.
    expect(html).not.toContain("Zaręczynowe");
    expect(html).toContain("<hr");
  });

  test("renders nothing without categories", () => {
    expect(renderShell(<CategoryList categories={[]} />)).toBe("");
  });
});
