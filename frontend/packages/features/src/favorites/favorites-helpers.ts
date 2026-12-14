import type {
  FavoriteProduct,
  ProductImage,
  ProductList,
  ProductVariant,
} from "@olivin/api/generated/apps/schemas";

/** Maksymalny rozmiar strony narzucany przez API produktów (`max_page_size = 100`). */
export const MAX_PRODUCTS_PAGE_SIZE = 100;

/** Wspólny kształt karty ulubionego produktu (z `GET /favorites/` lub `GET /products/?slug=`). */
export type FavoriteCardItem = Pick<
  FavoriteProduct | ProductList,
  "id" | "name" | "slug" | "cheapestVariant" | "variantCount"
>;

/** Możliwa akcja przycisku „Do koszyka” na karcie ulubionych. */
export type FavoriteCartAction = "add" | "select_variant" | "unavailable";

/**
 * Ustawia produkty pobrane z `GET /products/?slug=...` w kolejności
 * zapisanej na liście gościa.
 *
 * Args:
 *     products: Produkty zwrócone przez API.
 *     slugs: Kolejność slugów z pamięci lokalnej.
 *
 * Returns:
 *     Lista kart w kolejności z pamięci lokalnej.
 */
export function sortProductsBySlugOrder<T extends { slug: string }>(
  products: readonly T[],
  slugs: readonly string[],
): T[] {
  const bySlug = new Map<string, T>();
  for (const product of products) {
    bySlug.set(product.slug, product);
  }

  const sorted: T[] = [];
  for (const slug of slugs) {
    const match = bySlug.get(slug);
    if (match) {
      sorted.push(match);
    }
  }

  return sorted;
}

/**
 * Dzieli listę slugów na porcje o maksymalnym rozmiarze strony API.
 *
 * Args:
 *     slugs: Lista slugów do podziału.
 *     chunkSize: Maksymalna liczba slugów w jednej porcji (domyślnie 100).
 *
 * Returns:
 *     Tablica porcji slugów.
 */
export function chunkSlugs(
  slugs: readonly string[],
  chunkSize = MAX_PRODUCTS_PAGE_SIZE,
): string[][] {
  if (slugs.length === 0) {
    return [];
  }

  const size = Math.max(1, chunkSize);
  const chunks: string[][] = [];
  for (let i = 0; i < slugs.length; i += size) {
    chunks.push(slugs.slice(i, i + size));
  }
  return chunks;
}

/**
 * Wyznacza zachowanie przycisku „Do koszyka” na karcie ulubionych (#551).
 *
 * Produkt z wieloma wariantami zawsze kieruje na stronę produktu, nawet gdy
 * najtańszy wariant jest chwilowo wyprzedany — pozostałe warianty mogą być dostępne.
 *
 * Args:
 *     item: Karta produktu z liczbą wariantów i najtańszym wariantem.
 *
 * Returns:
 *     `"add"` przy dokładnie jednym dostępnym wariancie, `"select_variant"`
 *     przy wielu wariantach lub `"unavailable"` bez wariantu do kupienia.
 */
export function resolveFavoriteCartAction(
  item: Pick<FavoriteCardItem, "cheapestVariant" | "variantCount">,
): FavoriteCartAction {
  if (item.variantCount <= 0) {
    return "unavailable";
  }

  if (item.variantCount > 1) {
    return "select_variant";
  }

  const variant = item.cheapestVariant;
  if (!variant || !variant.isAvailable) {
    return "unavailable";
  }

  return "add";
}

/**
 * Wybiera główne zdjęcie najtańszego wariantu karty ulubionych.
 *
 * Args:
 *     variant: Najtańszy wariant produktu.
 *
 * Returns:
 *     Obiekt zdjęcia oraz preferowany URL (400/800) lub `undefined`.
 */
export function getPrimaryVariantImage(
  variant: ProductVariant | null | undefined,
): { image: ProductImage; url: string } | undefined {
  const images = variant?.images;
  if (!images || images.length === 0) {
    return undefined;
  }

  const image = images.find((img) => img.isPrimary) ?? images[0];
  const url =
    image.urls["400"] ?? image.urls["800"] ?? Object.values(image.urls)[0];

  if (!url) {
    return undefined;
  }

  return { image, url };
}
