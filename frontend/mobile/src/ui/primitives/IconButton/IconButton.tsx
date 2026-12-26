import type { ComponentProps } from "react";
import { Pressable } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useThemeRoles } from "@core/theme/use-theme-roles";

/** Pole dotyku w punktach; `size-11` w NativeWind daje 38,5 pt (rem = 14). */
const TOUCH_TARGET = { width: 44, height: 44 };

export interface IconButtonProps {
  /** Etykieta dla czytnika ekranu; przycisk nie ma widocznego tekstu. */
  label: string;
  icon: ComponentProps<typeof Ionicons>["name"];
  onPress: () => void;
  /** Kolor ikony; domyślnie rola `foreground` aktywnego motywu. */
  color?: string;
}

/**
 * Okrągły przycisk-ikona (style.md, „Przycisk-ikona”).
 *
 * Args:
 *     label: Etykieta dostępności.
 *     icon: Nazwa ikony Ionicons.
 *     onPress: Obsługa naciśnięcia.
 *     color: Kolor ikony, gdy przycisk leży w sekcji o innym motywie.
 */
export function IconButton({ label, icon, onPress, color }: IconButtonProps) {
  const roles = useThemeRoles();

  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      className="items-center justify-center rounded-full border border-input bg-background/65"
      onPress={onPress}
      style={TOUCH_TARGET}
    >
      <Ionicons color={color ?? roles.foreground} name={icon} size={20} />
    </Pressable>
  );
}
