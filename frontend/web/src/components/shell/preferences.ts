import { isLocale, type Locale } from "@olivin/i18n";

/**
 * Preferencje szkieletu sklepu web (#495): motyw i stan panelu bocznego.
 *
 * Obie żyją w ciasteczkach. Serwer ich nie czyta: odczyt cookie w root
 * layoucie wyłączyłby statyczną powłokę wszystkich stron (Cache Components,
 * ADR 0034). Zamiast tego `PREFERENCES_SCRIPT` w `<head>` poprawia `<html>`
 * synchronicznie, przed pierwszym malowaniem, więc nie ma mignięcia.
 */
export const THEME_COOKIE = "theme";
export const PANEL_COOKIE = "panel";

export type Theme = "dark" | "light";
export type PanelState = "expanded" | "collapsed";

const ONE_YEAR_SECONDS = 31_536_000;

/**
 * Nagłówek `document.cookie` dla preferencji zapamiętanej na rok.
 *
 * Args:
 *     name: Nazwa ciasteczka.
 *     value: Wartość ciasteczka.
 *     secure: Czy strona działa po HTTPS (dokłada `Secure`).
 *
 * Returns:
 *     Gotowy łańcuch do przypisania w `document.cookie`.
 */
export function preferenceCookie(
  name: string,
  value: string,
  secure: boolean,
): string {
  const secureFlag = secure ? "; Secure" : "";
  return `${name}=${value}; path=/; max-age=${ONE_YEAR_SECONDS}; SameSite=Lax${secureFlag}`;
}

function isHttps(): boolean {
  return typeof location !== "undefined" && location.protocol === "https:";
}

/**
 * Przełącza motyw: klasa `dark` na `<html>` i zapis w ciasteczku.
 *
 * Args:
 *     theme: Motyw do włączenia.
 */
export function applyTheme(theme: Theme): void {
  document.documentElement.classList.toggle("dark", theme === "dark");
  document.cookie = preferenceCookie(THEME_COOKIE, theme, isHttps());
}

/**
 * Nadpisuje domyślny stan panelu (zależny od szerokości) i zapisuje wybór.
 *
 * Args:
 *     state: Stan panelu od teraz, na każdej szerokości ≥ 640 px.
 */
export function applyPanelState(state: PanelState): void {
  document.documentElement.dataset.panel = state;
  document.cookie = preferenceCookie(PANEL_COOKIE, state, isHttps());
}

/**
 * Skrypt w `<head>` uruchamiany przed pierwszym malowaniem.
 *
 * Serwer renderuje `class="dark"` (ciemny jest domyślny) i
 * `data-panel="auto"` (stan z breakpointów). Skrypt zdejmuje `dark` przy
 * `theme=light` i wpisuje `data-panel` z ciasteczka. Nieznane wartości
 * zostawiają domyślne.
 */
export const PREFERENCES_SCRIPT = `(function(){try{var d=document.documentElement,c=document.cookie;if(/(?:^|; )${THEME_COOKIE}=light(?:;|$)/.test(c))d.classList.remove("dark");var m=c.match(/(?:^|; )${PANEL_COOKIE}=(expanded|collapsed)(?:;|$)/);if(m)d.setAttribute("data-panel",m[1])}catch(e){}})()`;

/**
 * Ta sama trasa w innym języku (`/pl/…` ↔ `/en/…`).
 *
 * Args:
 *     pathname: Bieżąca ścieżka z prefiksem języka, np. `/pl/products`.
 *     locale: Język docelowy.
 *
 * Returns:
 *     Ścieżka z podmienionym prefiksem; bez prefiksu języka — dopisany.
 */
export function switchLocalePath(pathname: string, locale: Locale): string {
  const segments = pathname.split("/").filter(Boolean);
  const rest = isLocale(segments[0]) ? segments.slice(1) : segments;

  return `/${[locale, ...rest].join("/")}`;
}
