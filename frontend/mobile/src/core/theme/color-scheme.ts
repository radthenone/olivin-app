import { colorScheme } from "nativewind";

/** Tryb motywu aplikacji mobilnej. */
export type MobileTheme = "light" | "dark";

/**
 * Motyw startowy aplikacji mobilnej.
 *
 * Dlaczego istnieje:
 * ciemny motyw jest domyślny (#494). Jasny działa jako drugi i przełącza go
 * `toggleMobileTheme`, wystawiona dla arkusza konta (#498).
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

/**
 * Przełącza motyw na przeciwny i zwraca nowy.
 *
 * Args:
 *     current: Aktualny motyw; brak wartości traktowany jak ciemny.
 *
 * Returns:
 *     Motyw ustawiony po przełączeniu.
 */
export function toggleMobileTheme(
  current: MobileTheme | undefined,
): MobileTheme {
  const next: MobileTheme = current === "light" ? "dark" : "light";
  setMobileTheme(next);
  return next;
}
