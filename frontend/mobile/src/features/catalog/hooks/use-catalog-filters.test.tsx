import { describe, expect, test } from "bun:test";
import { renderToString } from "react-dom/server";
import type { CatalogFilterState } from "@olivin/features/catalog";
import { useCatalogFilters } from "./use-catalog-filters";

function renderHook(initial: CatalogFilterState) {
  const changes: CatalogFilterState[] = [];
  let api!: ReturnType<typeof useCatalogFilters>;
  function Probe() {
    api = useCatalogFilters(initial, (next) => changes.push(next));
    return null;
  }
  renderToString(<Probe />);
  return { api, changes };
}

describe("useCatalogFilters", () => {
  test("reports every filter, phrase and ordering change from page one", () => {
    const { api, changes } = renderHook({ stone: "ruby", page: 4 });

    api.changeFilters({ material: "gold" });
    api.changeFilters({ search: "opal" });
    api.changeFilters({ ordering: "price" });

    expect(changes).toEqual([
      { stone: "ruby", material: "gold", page: 1 },
      { stone: "ruby", search: "opal", page: 1 },
      { stone: "ruby", ordering: "price", page: 1 },
    ]);
  });

  test("clears filters and the phrase in one step but keeps the ordering", () => {
    const { api, changes } = renderHook({
      material: "gold",
      priceMin: 10,
      search: "opal",
      ordering: "price",
    });

    api.clearFiltersAndSearch();
    api.clearFilters();

    expect(changes).toEqual([
      { ordering: "price", page: 1 },
      { ordering: "price", search: "opal", page: 1 },
    ]);
  });

  test("treats a phrase, but not ordering alone, as narrowing the result", () => {
    expect(renderHook({ search: "opal" }).api.isNarrowed).toBe(true);
    expect(renderHook({ material: "gold" }).api.isNarrowed).toBe(true);
    expect(renderHook({ ordering: "price" }).api.isNarrowed).toBe(false);
  });
});
