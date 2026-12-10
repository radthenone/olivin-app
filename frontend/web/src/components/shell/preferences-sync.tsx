"use client";

import { useLayoutEffect } from "react";

import {
  PANEL_COOKIE,
  THEME_COOKIE,
  applyCookiePreferences,
} from "./preferences";

/**
 * Powtarza `PREFERENCES_SCRIPT` po remontażu `<html>` (#495).
 *
 * Miękka zmiana języka remontuje root layout (segment `[locale]`), więc
 * React wpisuje na `<html>` serwerowe `class="dark"` i `data-panel="auto"`,
 * a skrypt w `<head>` nie odpala się ponownie. Efekt układu przywraca motyw
 * i stan panelu z ciasteczek przed malowaniem. Renderuj go w `<body>`, żeby
 * remontował się razem z `<html>`.
 */
export function PreferencesSync() {
  useLayoutEffect(() => {
    applyCookiePreferences(THEME_COOKIE, PANEL_COOKIE);
  }, []);

  return null;
}
