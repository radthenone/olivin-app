import { Pressable, Text } from "react-native";

/** Wysokość pozycji arkusza w punktach (spec 498). */
const ITEM_HEIGHT = { height: 48 };

/**
 * Pozycja arkusza menu albo konta.
 *
 * Args:
 *     label: Tekst pozycji.
 *     onPress: Obsługa naciśnięcia.
 */
export function SheetItem({
  label,
  onPress,
}: {
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="link"
      className="justify-center rounded-md px-3 active:bg-muted"
      onPress={onPress}
      style={ITEM_HEIGHT}
    >
      <Text className="text-base text-foreground">{label}</Text>
    </Pressable>
  );
}
