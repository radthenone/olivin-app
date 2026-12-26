import { useState } from "react";
import {
  countSelectedFilters,
  withFilterChange,
  type CatalogFilterState,
} from "@olivin/features/catalog";
import { CLEARED_FILTERS } from "../filter-draft";

/**
 * Stan filtrów, frazy i sortowania jednej listy produktów.
 *
 * Każda zmiana przechodzi przez jedną funkcję, więc żadna nie ominie powrotu
 * na początek listy (kryterium #365).
 *
 * Args:
 *     initial: Stan z parametrów trasy.
 *     onChange: Wywoływane przy każdej zmianie z nowym stanem; ekran przewija tu listę.
 *
 * Returns:
 *     Stan filtrów, liczba wybranych filtrów i akcje zmiany.
 */
export function useCatalogFilters(
  initial: CatalogFilterState,
  onChange: (next: CatalogFilterState) => void,
) {
  const [filters, setFilters] = useState(initial);
  const selectedCount = countSelectedFilters(filters);

  const changeFilters = (updates: Partial<CatalogFilterState>) => {
    const next = withFilterChange(filters, updates);
    setFilters(next);
    onChange(next);
  };

  return {
    filters,
    selectedCount,
    /** Czy wynik zawęża filtr albo fraza; samo sortowanie niczego nie ukrywa. */
    isNarrowed: selectedCount > 0 || filters.search !== undefined,
    changeFilters,
    /** Usuwa filtry, zostawia frazę i sortowanie. */
    clearFilters: () => changeFilters(CLEARED_FILTERS),
    /** Usuwa filtry i frazę, zostawia sortowanie. */
    clearFiltersAndSearch: () =>
      changeFilters({ ...CLEARED_FILTERS, search: undefined }),
  };
}
