import { describe, expect, test } from "bun:test";
import type { Category } from "@olivin/api/generated/apps/schemas";
import {
  countSelectedFilters,
  findCategoryPath,
  flattenCategories,
  getCategoryDimensionOptions,
} from "./categories";
import { CATALOG_SIZES } from "./filters";

function category(slug: string, children: Category[] = []): Category {
  return { id: slug, slug, name: slug, children } as Category;
}

const tree = [
  category("pierscionki", [
    category("zareczynowe", [category("vintage")]),
    category("obraczki"),
  ]),
  category("kolczyki"),
];

describe("category tree", () => {
  test("flattens the tree with a parent before its children", () => {
    expect(flattenCategories(tree).map((item) => item.slug)).toEqual([
      "pierscionki",
      "zareczynowe",
      "vintage",
      "obraczki",
      "kolczyki",
    ]);
  });

  test("finds a nested category together with its ancestors", () => {
    expect(findCategoryPath(tree, "vintage").map((item) => item.slug)).toEqual([
      "pierscionki",
      "zareczynowe",
      "vintage",
    ]);
  });

  test("returns an empty path for an unknown slug", () => {
    expect(findCategoryPath(tree, "zegarki")).toEqual([]);
  });
});

describe("size and length rule", () => {
  const ringPaths = [
    ["pierscionki"],
    ["pierscionki", "zareczynowe"],
    ["obraczki"],
    ["rings"],
    ["engagement_rings"],
    ["wedding-rings"],
  ];
  for (const path of ringPaths) {
    test(`offers sizes only for ${path.join("/")}`, () => {
      expect(getCategoryDimensionOptions(path)).toEqual({
        sizes: CATALOG_SIZES,
        lengths: [],
      });
    });
  }

  test("offers bracelet lengths only for bracelets", () => {
    for (const slug of ["bransoletki", "bracelets"]) {
      const { sizes, lengths } = getCategoryDimensionOptions([slug]);
      expect(sizes).toEqual([]);
      expect(lengths.map(Number)).toEqual([16, 18, 20]);
    }
  });

  test("offers necklace lengths only for necklaces", () => {
    for (const slug of ["naszyjniki", "necklaces"]) {
      const { sizes, lengths } = getCategoryDimensionOptions([slug]);
      expect(sizes).toEqual([]);
      expect(lengths.map(Number)).toEqual([
        36, 38, 40, 42, 45, 50, 55, 60, 70, 80,
      ]);
    }
  });

  test("inherits the rule from the nearest known ancestor", () => {
    const { sizes } = getCategoryDimensionOptions(["pierscionki", "vintage"]);
    expect(sizes).toEqual(CATALOG_SIZES);
  });

  test("offers neither for earrings, unknown categories and all products", () => {
    for (const path of [["kolczyki"], ["earrings"], ["zegarki"], []]) {
      expect(getCategoryDimensionOptions(path)).toEqual({
        sizes: [],
        lengths: [],
      });
    }
  });
});

describe("selected filter count", () => {
  test("ignores search, ordering and page", () => {
    expect(
      countSelectedFilters({ search: "opal", ordering: "price", page: 2 }),
    ).toBe(0);
  });

  test("counts a price range as one filter", () => {
    expect(
      countSelectedFilters({ material: "gold", priceMin: 0, priceMax: 500 }),
    ).toBe(2);
    expect(countSelectedFilters({ priceMax: 500 })).toBe(1);
  });
});
