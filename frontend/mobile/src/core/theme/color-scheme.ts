import { colorScheme } from "nativewind";

/** Tryb motywu aplikacji mobilnej. */
export type MobileTheme = "light" | "dark";

/**
 * Motyw startowy aplikacji mobilnej.
 *
 * Dlaczego istnieje:
 * ciemny motyw jest domyślny (#494). Jasny wybiera się w arkuszu konta, a wybór
 * zapamiętuje `useDevicePreferencesStore` (#498).
 */
export const DEFAULT_MOBILE_THEME: MobileTheme = "dark";

/**
 * Ustawia motyw aplikacji mobilnej przez NativeWind.
 *
 * Args:
 *     theme: Motyw do ustawienia, `"light"` albo `"dark"`.
 */
export function setMobileTheme(theme: MobileTheme): void {
  // Statyczny render web (expo export) działa w Node, gdzie NativeWind rzuca błąd.
  if (typeof window === "undefined") return;
  colorScheme.set(theme);
}
