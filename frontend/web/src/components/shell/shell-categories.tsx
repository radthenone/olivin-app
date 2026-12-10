import type { Category } from "@olivin/api/generated/apps/schemas";
import type { Locale } from "@olivin/i18n";

import { Skeleton } from "@/components/ui/skeleton";
import { getCategoriesTreeForPage } from "@/lib/catalog-api";

import { CategoryList } from "./category-list";

/**
 * Kategorie panelu pobrane na serwerze z keszowanego drzewa (ADR 0034).
 *
 * Błąd katalogu ukrywa grupę zamiast wywracać szkielet każdej strony.
 *
 * Args:
 *     locale: Język treści z prefiksu adresu.
 */
export async function ShellCategories({ locale }: { locale: Locale }) {
  let categories: Category[];

  try {
    categories = await getCategoriesTreeForPage(locale);
  } catch {
    return null;
  }

  return <CategoryList categories={categories} />;
}

const SKELETON_ROWS = 6;

/** Stan ładowania grupy kategorii: 6 szkieletów wierszy 36 px. */
export function ShellCategoriesSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col">
      {Array.from({ length: SKELETON_ROWS }, (_, row) => (
        <div className="flex h-9 items-center" key={row}>
          <Skeleton className="h-4 w-32" />
        </div>
      ))}
    </div>
  );
}
