import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useTranslations } from "use-intl";
import {
  CATALOG_ORDERING_OPTIONS,
  DEFAULT_CATALOG_ORDERING,
  parseCatalogFilters,
  type CatalogCurrency,
  type CatalogFilterState,
  type CatalogOrdering,
} from "@olivin/features/catalog";
import { cn } from "@core/styles/cn";
import { useThemeRoles } from "@core/theme/use-theme-roles";
import {
  buttonTextVariants,
  buttonVariants,
} from "@ui/primitives/Button/button.variants";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@ui/primitives/Select";
import { TextField } from "@ui/primitives/TextField/TextField";
import { useFilterLabels } from "../hooks/use-filter-labels";

/** Powiększa przyciski 40 pt do pola dotyku 44 pt. */
const CONTROL_HIT_SLOP = 2;

/** Powiększa chipy 32 pt do pola dotyku 44 pt w pionie. */
const CHIP_HIT_SLOP = { top: 6, bottom: 6 };

const VALUE_FILTER_KEYS = [
  "material",
  "metalColor",
  "fineness",
  "stone",
  "size",
  "length",
] as const;

export interface CatalogControlsProps {
  filters: CatalogFilterState;
  selectedCount: number;
  currency: CatalogCurrency;
  onChange: (updates: Partial<CatalogFilterState>) => void;
  onClearFilters: () => void;
  onOpenFilters: () => void;
}

/**
 * Wyszukiwarka, pasek „Filtry” i sortowanie oraz chipy nad listą produktów
 * (#365, spec `docs/design/365.md`). Przewijają się razem z listą.
 */
export function CatalogControls({
  filters,
  selectedCount,
  currency,
  onChange,
  onClearFilters,
  onOpenFilters,
}: CatalogControlsProps) {
  const t = useTranslations("catalog");
  const roles = useThemeRoles();

  return (
    <View className="gap-3">
      {/* Klucz przywraca tekst pola, gdy frazę wyczyści coś innego niż to pole. */}
      <CatalogSearchField
        key={filters.search ?? ""}
        onSearch={(search) => onChange({ search })}
        search={filters.search ?? ""}
      />
      <View className="flex-row justify-between gap-2 border-y border-border py-3">
        <Pressable
          accessibilityRole="button"
          className={cn(
            buttonVariants({ variant: "outline", size: "sm" }),
            "flex-row gap-2",
          )}
          hitSlop={CONTROL_HIT_SLOP}
          onPress={onOpenFilters}
          testID="catalog-filters-trigger"
        >
          <Ionicons color={roles.foreground} name="options-outline" size={16} />
          <Text
            className={buttonTextVariants({ variant: "outline", size: "sm" })}
          >
            {selectedCount > 0
              ? t("filters.headingCount", { count: selectedCount })
              : t("filters.heading")}
          </Text>
        </Pressable>
        <CatalogSort
          currency={currency}
          onChange={(ordering) => onChange({ ordering })}
          ordering={filters.ordering ?? DEFAULT_CATALOG_ORDERING}
        />
      </View>
      {selectedCount > 0 ? (
        <FilterChips
          currency={currency}
          filters={filters}
          onChange={onChange}
          onClear={onClearFilters}
        />
      ) : null}
    </View>
  );
}

function CatalogSearchField({
  search,
  onSearch,
}: {
  search: string;
  onSearch: (search: string | undefined) => void;
}) {
  const t = useTranslations("catalog.search");
  const roles = useThemeRoles();
  const [text, setText] = useState(search);

  return (
    <View>
      <TextField
        accessibilityLabel={t("label")}
        autoCorrect={false}
        className="h-10 bg-transparent pr-11 text-sm"
        onChangeText={setText}
        onSubmitEditing={() =>
          onSearch(parseCatalogFilters({ search: text }).search)
        }
        placeholder={t("placeholder")}
        returnKeyType="search"
        testID="catalog-search"
        value={text}
      />
      {text ? (
        <Pressable
          accessibilityLabel={t("clear")}
          accessibilityRole="button"
          className="absolute inset-y-0 right-0 w-11 items-center justify-center"
          hitSlop={CONTROL_HIT_SLOP}
          onPress={() => {
            setText("");
            if (search) onSearch(undefined);
          }}
        >
          <Ionicons color={roles["muted-foreground"]} name="close" size={16} />
        </Pressable>
      ) : null}
    </View>
  );
}

function CatalogSort({
  ordering,
  currency,
  onChange,
}: {
  ordering: CatalogOrdering;
  currency: CatalogCurrency;
  onChange: (ordering: CatalogOrdering) => void;
}) {
  const t = useTranslations("catalog.sort");
  const roles = useThemeRoles();
  const labels = useFilterLabels(currency);
  const current = labels.ordering(ordering);

  return (
    <Select
      onValueChange={(option) => {
        const next = CATALOG_ORDERING_OPTIONS.find(
          (value) => value === option?.value,
        );
        if (next && next !== ordering) onChange(next);
      }}
      value={{ value: ordering, label: current }}
    >
      <SelectTrigger
        accessibilityLabel={t("current", { value: current })}
        className="h-10 gap-2 bg-transparent px-3"
        hitSlop={CONTROL_HIT_SLOP}
        testID="catalog-sort-trigger"
      >
        <Text
          className={buttonTextVariants({ variant: "outline", size: "sm" })}
        >
          {current}
        </Text>
        <Ionicons color={roles.foreground} name="chevron-down" size={16} />
      </SelectTrigger>
      <SelectContent align="end">
        {CATALOG_ORDERING_OPTIONS.map((option) => (
          <SelectItem
            key={option}
            label={labels.ordering(option)}
            value={option}
          />
        ))}
      </SelectContent>
    </Select>
  );
}

function FilterChips({
  filters,
  currency,
  onChange,
  onClear,
}: {
  filters: CatalogFilterState;
  currency: CatalogCurrency;
  onChange: (updates: Partial<CatalogFilterState>) => void;
  onClear: () => void;
}) {
  const t = useTranslations("catalog.filters");
  const roles = useThemeRoles();
  const labels = useFilterLabels(currency);
  const price = labels.price(filters);

  const chips = VALUE_FILTER_KEYS.flatMap((key) => {
    const value = filters[key];
    return value === undefined
      ? []
      : [
          {
            key: key as string,
            label: labels.value(key, value),
            updates: { [key]: undefined } as Partial<CatalogFilterState>,
          },
        ];
  });
  if (price !== null) {
    chips.push({
      key: "price",
      label: price,
      updates: { priceMin: undefined, priceMax: undefined },
    });
  }

  return (
    <View className="flex-row flex-wrap items-center gap-2">
      {chips.map((chip) => (
        <Pressable
          key={chip.key}
          accessibilityLabel={t("remove", { value: chip.label })}
          accessibilityRole="button"
          className="h-8 flex-row items-center gap-1.5 rounded-full border border-border px-3"
          hitSlop={CHIP_HIT_SLOP}
          onPress={() => onChange(chip.updates)}
        >
          <Text className="text-sm text-foreground">{chip.label}</Text>
          <Ionicons color={roles["muted-foreground"]} name="close" size={16} />
        </Pressable>
      ))}
      <Pressable
        accessibilityRole="button"
        className="h-8 justify-center px-1"
        hitSlop={CHIP_HIT_SLOP}
        onPress={onClear}
      >
        <Text className="text-sm text-highlight">{t("clearShort")}</Text>
      </Pressable>
    </View>
  );
}
