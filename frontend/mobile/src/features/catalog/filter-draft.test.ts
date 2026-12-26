import { describe, expect, test } from "bun:test";
import {
  withFilterChange,
  type CatalogFilterState,
} from "@olivin/features/catalog";
import {
  CLEARED_FILTERS,
  createFilterDraft,
  EMPTY_FILTER_DRAFT,
  toFilterUpdates,
  toggleDraftValue,
  type CatalogFilterDraft,
} from "./filter-draft";

const applyFilterDraft = (
  current: CatalogFilterState,
  draft: CatalogFilterDraft,
) => withFilterChange(current, toFilterUpdates(draft));

const filters: CatalogFilterState = {
  material: "gold",
  priceMin: 100,
  search: "opal",
  ordering: "price",
  page: 3,
};

describe("catalog filter draft", () => {
  test("round-trips the current filters and returns to the first page", () => {
    expect(applyFilterDraft(filters, createFilterDraft(filters))).toEqual({
      ...filters,
      page: 1,
    });
  });

  test("keeps one value per group and deselects it on the second tap", () => {
    const silver = toggleDraftValue(EMPTY_FILTER_DRAFT, "material", "silver");
    const gold = toggleDraftValue(silver, "material", "gold");
    expect(gold.values.material).toBe("gold");
    expect(
      toggleDraftValue(gold, "material", "gold").values.material,
    ).toBeUndefined();
  });

  test("does not change the applied filters while editing the draft", () => {
    toggleDraftValue(createFilterDraft(filters), "material", "silver");
    expect(filters.material).toBe("gold");
  });

  test("accepts a decimal comma and thousands spaces in prices", () => {
    const next = applyFilterDraft(
      {},
      { ...EMPTY_FILTER_DRAFT, priceMin: "99,50", priceMax: "1 200" },
    );
    expect(next).toEqual({ priceMin: 99.5, priceMax: 1200, page: 1 });
  });

  test("treats an invalid price as no filter", () => {
    const draft = { ...EMPTY_FILTER_DRAFT, priceMin: "abc", priceMax: "-5" };
    expect(applyFilterDraft({}, draft)).toEqual({ page: 1 });
  });

  test("clearing the draft or the chips keeps the phrase and ordering", () => {
    const kept = { search: "opal", ordering: "price", page: 1 } as const;
    expect(applyFilterDraft(filters, EMPTY_FILTER_DRAFT)).toEqual(kept);
    expect(withFilterChange(filters, CLEARED_FILTERS)).toEqual(kept);
  });
});
