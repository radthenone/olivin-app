import { useQuery } from "@tanstack/react-query";
import type { Category } from "@olivin/api/generated/apps/schemas";
import { getActiveLocale } from "@core/i18n";
import { mobileCatalogClient } from "../services/catalog.service";

/**
 * Pobiera drzewo kategorii w bieżącym języku.
 *
 * Lista produktów i menu czytają ten sam wpis cache, więc wejście w kategorię
 * z menu nie czeka na nazwę.
 */
export function useCatalogCategories() {
  const locale = getActiveLocale();

  return useQuery<Category[], Error>({
    queryKey: ["catalog", "categories", { locale }] as const,
    queryFn: () => mobileCatalogClient.fetchCategoriesTree(locale),
  });
}
