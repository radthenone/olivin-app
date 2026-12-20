import { describe, expect, test } from "bun:test";
import type { ProductVariant } from "@olivin/api/generated/apps/schemas";

import {
  chunkSlugs,
  resolveFavoriteCartAction,
  sortProductsBySlugOrder,
  type FavoriteCardItem,
} from "./favorites-helpers";

function makeItem(
  slug: string,
  variantCount: number,
  isAvailable = true,
): FavoriteCardItem {
  return {
    id: `id-${slug}`,
    name: `Product ${slug}`,
    slug,
    variantCount,
    cheapestVariant:
      variantCount > 0
        ? ({
            id: `variant-${slug}`,
            sku: `SKU-${slug}`,
            isAvailable,
            isLowStock: false,
            available: isAvailable ? 2 : 0,
            images: [],
            price: { amount: 12000, currency: "PLN" },
          } as unknown as ProductVariant)
        : null,
  };
}

describe("favorites-helpers", () => {
  test("sorts products according to the saved slug order", () => {
    const products = [makeItem("b", 1), makeItem("c", 1), makeItem("a", 1)];

    const sorted = sortProductsBySlugOrder(products, ["a", "b", "c"]);

    expect(sorted.map((item) => item.slug)).toEqual(["a", "b", "c"]);
  });

  test("drops unknown products and ignores missing slugs", () => {
    const products = [makeItem("c", 1), makeItem("a", 1)];

    const sorted = sortProductsBySlugOrder(products, ["a", "missing", "c"]);

    expect(sorted.map((item) => item.slug)).toEqual(["a", "c"]);
  });

  test("chunks slugs into pages up to the given limit", () => {
    expect(chunkSlugs([])).toEqual([]);
    expect(chunkSlugs(["a", "b", "c", "d", "e"], 2)).toEqual([
      ["a", "b"],
      ["c", "d"],
      ["e"],
    ]);
  });

  test("resolves cart action as add when there is one available variant", () => {
    expect(resolveFavoriteCartAction(makeItem("ring", 1, true))).toBe("add");
  });

  test("resolves cart action as select_variant when there are multiple variants even if cheapest is sold out", () => {
    expect(resolveFavoriteCartAction(makeItem("ring", 3, true))).toBe(
      "select_variant",
    );
    expect(resolveFavoriteCartAction(makeItem("ring", 3, false))).toBe(
      "select_variant",
    );
  });

  test("resolves cart action as unavailable when variant is missing or single variant is out of stock", () => {
    expect(resolveFavoriteCartAction(makeItem("ring", 0, false))).toBe(
      "unavailable",
    );
    expect(resolveFavoriteCartAction(makeItem("ring", 1, false))).toBe(
      "unavailable",
    );
  });
});
