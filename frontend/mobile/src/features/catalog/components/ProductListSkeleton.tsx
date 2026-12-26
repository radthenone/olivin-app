import { View } from "react-native";

/**
 * Szkielet siatki produktów w układzie listy: 2 kolumny bez własnego paddingu.
 *
 * Args:
 *     count: Liczba kafelków, zaokrąglana w górę do pełnych wierszy.
 */
export function ProductListSkeleton({ count = 4 }: { count?: number }) {
  return (
    <View className="gap-4">
      {Array.from({ length: Math.ceil(count / 2) }, (_, row) => (
        <View key={row} className="flex-row gap-x-3">
          {[0, 1].map((column) => (
            <View key={column} className="flex-1 gap-2">
              <View className="aspect-square w-full rounded-lg bg-muted" />
              <View className="h-4 w-3/4 rounded-sm bg-muted" />
              <View className="h-4 w-1/2 rounded-sm bg-muted" />
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}
