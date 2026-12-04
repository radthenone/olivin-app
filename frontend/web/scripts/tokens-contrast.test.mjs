import { describe, expect, test } from "bun:test";

import tokens from "@olivin/tokens";

/**
 * Luminancja względna koloru według WCAG 2.x.
 *
 * Args:
 *   hex: Kolor w zapisie `#RRGGBB`.
 *
 * Returns:
 *   Luminancję z zakresu 0–1.
 */
function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * Współczynnik kontrastu dwóch kolorów według WCAG 2.x.
 *
 * Args:
 *   a: Pierwszy kolor `#RRGGBB`.
 *   b: Drugi kolor `#RRGGBB`.
 *
 * Returns:
 *   Współczynnik od 1 do 21.
 */
function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

// Tekst zwykły wymaga 4.5:1 (WCAG 1.4.3), granica kontrolki i pierścień
// fokusu 3:1 (WCAG 1.4.11).
const TEXT_PAIRS = [
  ["foreground", "background"],
  ["card-foreground", "card"],
  ["popover-foreground", "popover"],
  ["primary-foreground", "primary"],
  ["secondary-foreground", "secondary"],
  ["muted-foreground", "muted"],
  ["muted-foreground", "background"],
  ["accent-foreground", "accent"],
  ["destructive-foreground", "destructive"],
  ["destructive", "background"],
  ["destructive", "card"],
  ["primary", "background"],
  ["primary-foreground", "primary-hover"],
  ["highlight", "background"],
  ["highlight", "card"],
  ["sidebar-foreground", "sidebar"],
  ["sidebar-primary-foreground", "sidebar-primary"],
  ["sidebar-accent-foreground", "sidebar-accent"],
];
const UI_PAIRS = [
  ["input", "background"],
  ["input", "card"],
  ["ring", "background"],
  ["ring", "card"],
];

/**
 * Role w obu trybach muszą być czytelne — kontrast liczony jest z wartości
 * ról, więc nowa paleta, która go łamie, zatrzymuje testy zamiast trafić do
 * interfejsu.
 */
describe.each(["light", "dark"])("roles.%s contrast", (mode) => {
  const roles = tokens.roles[mode];

  test.each(TEXT_PAIRS)("%s on %s reaches 4.5:1", (fg, bg) => {
    expect(contrast(roles[fg], roles[bg])).toBeGreaterThanOrEqual(4.5);
  });

  test.each(UI_PAIRS)("%s against %s reaches 3:1", (fg, bg) => {
    expect(contrast(roles[fg], roles[bg])).toBeGreaterThanOrEqual(3);
  });

  test("defines the same role names as the light mode", () => {
    expect(Object.keys(roles)).toEqual(Object.keys(tokens.roles.light));
  });
});
