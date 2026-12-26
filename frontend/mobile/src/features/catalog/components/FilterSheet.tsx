import { useState, type ReactNode } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useTranslations } from "use-intl";
import {
  CATALOG_FINENESSES,
  CATALOG_MATERIALS,
  CATALOG_METAL_COLORS,
  CATALOG_STONES,
  type CatalogCurrency,
  type CatalogFilterState,
  type CategoryDimensionOptions,
} from "@olivin/features/catalog";
import { cn } from "@core/styles/cn";
import { Button } from "@ui/primitives/Button";
import { Sheet, SheetContent } from "@ui/primitives/Sheet";
import { TextField } from "@ui/primitives/TextField/TextField";
import {
  createFilterDraft,
  EMPTY_FILTER_DRAFT,
  toFilterUpdates,
  toggleDraftValue,
  type CatalogValueFilters,
} from "../filter-draft";
import { useFilterLabels } from "../hooks/use-filter-labels";
import { MetalColorDot } from "./MetalColorDot";

export interface FilterSheetFormProps {
  /** Filtry obowiązujące na liście. */
  filters: CatalogFilterState;
  /** Rozmiary i długości dostępne w kategorii. */
  dimensions: CategoryDimensionOptions;
  /** Waluta pól ceny. */
  currency: CatalogCurrency;
  /** Zatwierdza wybór przyciskiem „Pokaż wyniki”. */
  onApply: (updates: Partial<CatalogFilterState>) => void;
}

export interface FilterSheetProps extends FilterSheetFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Arkusz „Filtry” (#365, spec `docs/design/365.md`).
 *
 * Wybór działa dopiero po „Pokaż wyniki”. Formularz montuje się przy każdym
 * otwarciu, więc inne zamknięcie porzuca zmiany.
 */
export function FilterSheet({
  open,
  onOpenChange,
  onApply,
  ...form
}: FilterSheetProps) {
  const t = useTranslations("catalog.filters");

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent closeLabel={t("close")} title={t("heading")}>
        <FilterSheetForm
          {...form}
          onApply={(updates) => {
            onOpenChange(false);
            onApply(updates);
          }}
        />
      </SheetContent>
    </Sheet>
  );
}

/** Grupy filtrów i stopka arkusza na własnej kopii wartości. */
export function FilterSheetForm({
  filters,
  dimensions,
  currency,
  onApply,
}: FilterSheetFormProps) {
  const t = useTranslations("catalog.filters");
  const labels = useFilterLabels(currency);
  const [draft, setDraft] = useState(() => createFilterDraft(filters));

  const renderGroup = <K extends keyof CatalogValueFilters>(
    key: K,
    options: readonly NonNullable<CatalogValueFilters[K]>[],
  ) =>
    options.length > 0 ? (
      <FilterGroup label={t(key as "material")}>
        <View className="flex-row flex-wrap gap-2">
          {options.map((option) => {
            const isSelected = draft.values[key] === option;
            return (
              <Pressable
                key={option}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                className={cn(
                  "h-10 flex-row items-center justify-center gap-2 rounded-md border",
                  key === "size" ? "w-12" : "px-3",
                  isSelected ? "border-primary bg-primary/20" : "border-border",
                )}
                hitSlop={2}
                onPress={() => setDraft(toggleDraftValue(draft, key, option))}
              >
                {key === "metalColor" ? (
                  <MetalColorDot
                    color={
                      option as NonNullable<CatalogFilterState["metalColor"]>
                    }
                  />
                ) : null}
                <Text className="text-sm text-foreground">
                  {labels.value(key, option)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </FilterGroup>
    ) : null;

  return (
    <>
      <ScrollView
        contentContainerClassName="px-5"
        keyboardShouldPersistTaps="handled"
      >
        {renderGroup("material", CATALOG_MATERIALS)}
        {renderGroup("metalColor", CATALOG_METAL_COLORS)}
        {renderGroup("fineness", CATALOG_FINENESSES)}
        {renderGroup("stone", CATALOG_STONES)}
        {renderGroup("size", dimensions.sizes)}
        {renderGroup("length", dimensions.lengths)}
        <FilterGroup label={t("priceInCurrency", { currency })}>
          <View className="flex-row gap-2">
            {(["priceMin", "priceMax"] as const).map((key) => {
              const label = t(key === "priceMin" ? "priceFrom" : "priceTo");
              return (
                <View key={key} className="flex-1">
                  <TextField
                    accessibilityLabel={label}
                    className="h-10 bg-transparent text-sm"
                    inputMode="decimal"
                    onChangeText={(text) => setDraft({ ...draft, [key]: text })}
                    placeholder={label}
                    value={draft[key]}
                  />
                </View>
              );
            })}
          </View>
        </FilterGroup>
      </ScrollView>
      <View className="flex-row gap-2 border-t border-border px-5 pb-7 pt-3">
        <Button
          className="h-11 flex-1"
          onPress={() => setDraft(EMPTY_FILTER_DRAFT)}
          size="sm"
          variant="outline"
        >
          {t("clearShort")}
        </Button>
        <Button
          className="h-11 flex-1"
          onPress={() => onApply(toFilterUpdates(draft))}
          size="sm"
        >
          {t("showResults")}
        </Button>
      </View>
    </>
  );
}

function FilterGroup({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <View className="gap-2 border-t border-border py-3">
      <Text className="text-sm text-muted-foreground">{label}</Text>
      {children}
    </View>
  );
}
