import { useLocale, useTranslations } from "use-intl";
import type {
  CatalogFilterState,
  CatalogOrdering,
} from "@olivin/features/catalog";
import { formatMoney } from "@olivin/money";
import type { CatalogValueFilters } from "../filter-draft";

/**
 * Waluta progów ceny: API porównuje je z cenami w groszach PLN, a kraj dostawy
 * przelicza tylko ceny w odpowiedzi.
 */
export const PRICE_FILTER_CURRENCY = "PLN";

const ORDERING_KEYS = {
  newest: "newest",
  price: "priceAsc",
  "-price": "priceDesc",
  name: "nameAsc",
  "-name": "nameDesc",
} as const satisfies Record<CatalogOrdering, string>;

/**
 * Nazwy wartości filtrów i sortowania w bieżącym języku.
 *
 * Arkusz i chipy pokazują te same teksty, więc składają je w jednym miejscu.
 */
export function useFilterLabels() {
  const t = useTranslations("catalog");
  const locale = useLocale();

  const value = <K extends keyof CatalogValueFilters>(
    key: K,
    raw: NonNullable<CatalogValueFilters[K]>,
  ): string => {
    switch (key) {
      case "material":
      case "metalColor":
      case "stone":
        return t(`${key}.${raw}` as Parameters<typeof t>[0]);
      case "length":
        return t("product.lengthValue", { value: raw });
      default:
        return raw;
    }
  };

  const money = (amount: number) =>
    formatMoney(
      { amount: Math.round(amount * 100), currency: PRICE_FILTER_CURRENCY },
      locale,
    );

  /** Zakres ceny jako jeden tekst albo `null`, gdy cena nie jest filtrem. */
  const price = ({
    priceMin,
    priceMax,
  }: Pick<CatalogFilterState, "priceMin" | "priceMax">): string | null => {
    if (priceMin !== undefined && priceMax !== undefined) {
      return t("filters.priceRangeValue", {
        from: money(priceMin),
        to: money(priceMax),
      });
    }
    if (priceMin !== undefined) {
      return t("filters.priceFromValue", { price: money(priceMin) });
    }
    if (priceMax !== undefined) {
      return t("filters.priceToValue", { price: money(priceMax) });
    }
    return null;
  };

  const ordering = (option: CatalogOrdering) =>
    t(`sort.${ORDERING_KEYS[option]}`);

  return { value, price, ordering };
}
