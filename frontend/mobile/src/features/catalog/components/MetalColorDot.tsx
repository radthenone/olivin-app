import { View } from "react-native";
import type { CatalogFilterState } from "@olivin/features/catalog";
import { cn } from "@core/styles/cn";

type MetalColor = NonNullable<CatalogFilterState["metalColor"]>;

/** Role najbliższe kolorom kruszcu: osobnych tokenów na nie nie ma. */
const DOT_CLASSES: Record<Exclude<MetalColor, "bicolor">, string> = {
  yellow: "bg-chart-2",
  white: "bg-muted-foreground",
  rose: "bg-destructive/60",
};

/** Kropka 10 pt przy nazwie koloru kruszcu; dwukolorowy ma dwie połówki. */
export function MetalColorDot({ color }: { color: MetalColor }) {
  if (color === "bicolor") {
    return (
      <View className="size-2.5 flex-row overflow-hidden rounded-full">
        <View className={cn("flex-1", DOT_CLASSES.yellow)} />
        <View className={cn("flex-1", DOT_CLASSES.white)} />
      </View>
    );
  }
  return <View className={cn("size-2.5 rounded-full", DOT_CLASSES[color])} />;
}
