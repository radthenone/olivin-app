import {
  parseCatalogPrice,
  type CatalogFilterState,
} from "@olivin/features/catalog";

/** Filtry z jedną wartością na grupę, w kolejności grup arkusza. */
export type CatalogValueFilters = Pick<
  CatalogFilterState,
  "material" | "metalColor" | "fineness" | "stone" | "size" | "length"
>;

/** Robocze wartości arkusza „Filtry”; cena to tekst z pola, zanim zostanie sprawdzona. */
export interface CatalogFilterDraft {
  values: CatalogValueFilters;
  priceMin: string;
  priceMax: string;
}

/** Pusty wybór w arkuszu. */
export const EMPTY_FILTER_DRAFT: CatalogFilterDraft = {
  values: {},
  priceMin: "",
  priceMax: "",
};

/**
 * Tworzy wartości arkusza z obowiązujących filtrów.
 *
 * Args:
 *     filters: Stan filtrów listy.
 *
 * Returns:
 *     Wartości robocze, które można zmieniać bez wpływu na listę.
 */
export function createFilterDraft(
  filters: CatalogFilterState,
): CatalogFilterDraft {
  const { material, metalColor, fineness, stone, size, length } = filters;
  return {
    values: { material, metalColor, fineness, stone, size, length },
    priceMin: filters.priceMin?.toString() ?? "",
    priceMax: filters.priceMax?.toString() ?? "",
  };
}

/**
 * Zaznacza wartość w grupie; ponowne wybranie tej samej wartości ją odznacza.
 *
 * Args:
 *     draft: Wartości robocze arkusza.
 *     key: Grupa filtra.
 *     value: Dotknięta wartość.
 *
 * Returns:
 *     Nowe wartości robocze.
 */
export function toggleDraftValue<K extends keyof CatalogValueFilters>(
  draft: CatalogFilterDraft,
  key: K,
  value: CatalogValueFilters[K],
): CatalogFilterDraft {
  return {
    ...draft,
    values: {
      ...draft.values,
      [key]: draft.values[key] === value ? undefined : value,
    },
  };
}

/** Czyta cenę z pola: polska klawiatura numeryczna wstawia przecinek i spacje. */
function parseDraftPrice(text: string): number | undefined {
  return parseCatalogPrice(text.replace(/\s/g, "").replace(",", "."));
}

/** Zmiana, która usuwa wszystkie filtry, a zostawia frazę i sortowanie. */
export const CLEARED_FILTERS = {
  material: undefined,
  metalColor: undefined,
  fineness: undefined,
  stone: undefined,
  size: undefined,
  length: undefined,
  priceMin: undefined,
  priceMax: undefined,
} satisfies Partial<CatalogFilterState>;

/**
 * Zamienia zatwierdzony wybór z arkusza na zmianę filtrów listy.
 *
 * Args:
 *     draft: Wartości robocze arkusza.
 *
 * Returns:
 *     Zmiana wszystkich filtrów: odznaczone mają `undefined`, więc znikają
 *     z listy. Frazy i sortowania nie zawiera.
 */
export function toFilterUpdates(
  draft: CatalogFilterDraft,
): Partial<CatalogFilterState> {
  return {
    ...CLEARED_FILTERS,
    ...draft.values,
    priceMin: parseDraftPrice(draft.priceMin),
    priceMax: parseDraftPrice(draft.priceMax),
  };
}
