import type {
  Category,
  ProductsListLength,
  ProductsListSize,
} from "@olivin/api/generated/apps/schemas";
import {
  CATALOG_LENGTHS,
  CATALOG_SIZES,
  type CatalogFilterState,
} from "./filters";

/** Najdłuższa bransoletka w centymetrach; dłuższe wartości to naszyjniki. */
const BRACELET_MAX_LENGTH = 20;

type CategoryKind = "ring" | "necklace" | "bracelet";

/**
 * Slugi kategorii, które mają filtr rozmiaru albo długości.
 *
 * Slug nadaje administrator, a API nie podaje rodzaju kategorii, więc
 * rozpoznajemy polskie i angielskie nazwy z menu sklepu.
 */
const CATEGORY_KINDS: ReadonlyMap<string, CategoryKind> = new Map([
  ["pierscionki", "ring"],
  ["zareczynowe", "ring"],
  ["pierscionki-zareczynowe", "ring"],
  ["obraczki", "ring"],
  ["rings", "ring"],
  ["engagement", "ring"],
  ["engagement-rings", "ring"],
  ["wedding-rings", "ring"],
  ["wedding-bands", "ring"],
  ["naszyjniki", "necklace"],
  ["necklaces", "necklace"],
  ["bransoletki", "bracelet"],
  ["bracelets", "bracelet"],
]);

/** Wartości filtrów rozmiaru i długości dostępne w kategorii; pusta lista = brak filtra. */
export interface CategoryDimensionOptions {
  sizes: readonly ProductsListSize[];
  lengths: readonly ProductsListLength[];
}

/**
 * Rozstrzyga, czy w kategorii pokazać filtr rozmiaru, długości, czy żaden.
 *
 * Podkategoria bez własnej reguły dziedziczy ją po najbliższym przodku.
 *
 * Args:
 *     path: Slugi od korzenia drzewa do kategorii; pusta lista to wszystkie produkty.
 *
 * Returns:
 *     Rozmiary dla pierścionków, zaręczynowych i obrączek, długości dla
 *     naszyjników i bransoletek (każde w swoim zakresie), w pozostałych puste listy.
 */
export function getCategoryDimensionOptions(
  path: readonly string[],
): CategoryDimensionOptions {
  const kind = path
    .map((slug) => CATEGORY_KINDS.get(slug.toLowerCase().replace(/_/g, "-")))
    .filter((value) => value !== undefined)
    .at(-1);

  if (kind === "ring") return { sizes: CATALOG_SIZES, lengths: [] };
  if (kind === undefined) return { sizes: [], lengths: [] };

  return {
    sizes: [],
    lengths: CATALOG_LENGTHS.filter((length) => {
      const isBraceletLength = Number(length) <= BRACELET_MAX_LENGTH;
      return kind === "bracelet" ? isBraceletLength : !isBraceletLength;
    }),
  };
}

/**
 * Spłaszcza drzewo kategorii w kolejności: rodzic, potem jego dzieci.
 *
 * Args:
 *     tree: Drzewo z `GET /categories/`.
 *
 * Returns:
 *     Wszystkie kategorie jako jedna lista.
 */
export function flattenCategories(tree: readonly Category[]): Category[] {
  return tree.flatMap((category) => [
    category,
    ...flattenCategories(category.children),
  ]);
}

/**
 * Szuka kategorii po slugu razem z jej przodkami.
 *
 * Args:
 *     tree: Drzewo z `GET /categories/`.
 *     slug: Slug szukanej kategorii.
 *
 * Returns:
 *     Kategorie od korzenia do szukanej albo pusta lista, gdy slugu nie ma.
 */
export function findCategoryPath(
  tree: readonly Category[],
  slug: string,
): Category[] {
  for (const category of tree) {
    if (category.slug === slug) return [category];
    const nested = findCategoryPath(category.children, slug);
    if (nested.length > 0) return [category, ...nested];
  }
  return [];
}

/**
 * Liczy wybrane filtry; cena od i do to jeden filtr.
 *
 * Args:
 *     state: Stan filtrów.
 *
 * Returns:
 *     Liczba filtrów bez wyszukiwania, sortowania i strony.
 */
export function countSelectedFilters(state: CatalogFilterState): number {
  return [
    state.material,
    state.metalColor,
    state.fineness,
    state.stone,
    state.size,
    state.length,
    state.priceMin ?? state.priceMax,
  ].filter((value) => value !== undefined).length;
}
