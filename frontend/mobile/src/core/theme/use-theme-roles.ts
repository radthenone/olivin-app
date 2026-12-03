import { roles, type SemanticRoles } from "@olivin/tokens";
import { useColorScheme } from "nativewind";

/**
 * Zwraca role aktualnego motywu dla miejsc, które nie przyjmują klas.
 *
 * Dlaczego istnieje:
 * `className` obsługuje NativeWind, ale `contentStyle`, `placeholderTextColor`
 * i style inline przyjmują wartości. Ten hook podaje je z tej samej listy ról,
 * co klasy, więc nie ma drugiego źródła kolorów.
 *
 * Returns:
 *     Mapa ról (`background`, `muted-foreground`, …) dla motywu aktywnego w NativeWind.
 */
export function useThemeRoles(): SemanticRoles {
  const { colorScheme } = useColorScheme();
  return colorScheme === "light" ? roles.light : roles.dark;
}
