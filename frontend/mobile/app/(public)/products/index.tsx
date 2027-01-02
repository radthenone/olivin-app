import { useLocalSearchParams } from "expo-router";
import { View } from "react-native";
import { parseCatalogFilters } from "@olivin/features/catalog";
import { Screen } from "@ui/layout/Screen";
import { ProductListScreen } from "@features/catalog/components/ProductListScreen";

/**
 * Trasa listy produktów; `?category=<slug>` zawęża ją do kategorii.
 */
export default function ProductsRoute() {
  const params = useLocalSearchParams();
  const category =
    typeof params.category === "string" && params.category
      ? params.category
      : undefined;

  return (
    <Screen className="px-0 py-0">
      <View className="flex-1">
        <ProductListScreen
          key={category}
          category={category}
          initialFilters={parseCatalogFilters(params)}
        />
      </View>
    </Screen>
  );
}
