const nativewind = require("nativewind/preset");
const plugin = require("tailwindcss/plugin");
const tokens = require("@olivin/tokens");

// Adapter tokenów dla Tailwinda v3 (wymaganego przez NativeWind 4).
// Web ma własny adapter dla v4 — patrz docs/adr/0002-tokeny-designu-jako-obiekt-typescript.md
// Wartości nie powstają tutaj; ten plik wyłącznie przekłada pakiet tokenów na
// kształt konfiguracji, którego oczekuje Tailwind.

/**
 * Trójka kanałów `r g b` z koloru `#rrggbb`. Tailwind składa z niej kolor z przezroczystością.
 *
 * Args:
 *     hex: Kolor w formacie `#rrggbb`.
 *
 * Returns:
 *     Kanały oddzielone spacjami, np. `250 249 247`.
 */
function toRgbTriplet(hex) {
  const value = parseInt(hex.slice(1), 16);
  return `${(value >> 16) & 255} ${(value >> 8) & 255} ${value & 255}`;
}

/**
 * Zmienne CSS jednego motywu, np. `--role-background: 250 249 247`.
 *
 * Args:
 *     mode: Nazwa motywu z pakietu tokenów, `light` albo `dark`.
 *
 * Returns:
 *     Mapa nazw zmiennych na trójki kanałów.
 */
function roleVariables(mode) {
  return Object.fromEntries(
    Object.entries(tokens.roles[mode]).map(([name, hex]) => [
      `--role-${name}`,
      toRgbTriplet(hex),
    ]),
  );
}

/** Kolory komponentów: `bg-background` czyta `--role-background` z aktywnego motywu. */
const roleColors = Object.fromEntries(
  Object.keys(tokens.roles.light).map((name) => [
    name,
    `rgb(var(--role-${name}) / <alpha-value>)`,
  ]),
);

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./styles/global.css",
    "./app/**/*.{js,jsx,ts,tsx}",
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  presets: [nativewind],
  darkMode: "class",
  theme: {
    screens: tokens.screens,
    extend: {
      // Role (bg-primary, text-muted-foreground…) to zmienne CSS: motyw wybiera ich wartości.
      colors: { ...tokens.colors, ...roleColors },
      fontFamily: tokens.fontFamily,
      fontSize: tokens.fontSize,
      fontWeight: tokens.fontWeight,
      borderRadius: tokens.borderRadius,
      boxShadow: tokens.boxShadow,
      spacing: tokens.spacing,
    },
  },
  plugins: [
    plugin(({ addBase }) => {
      addBase({
        ":root": roleVariables("light"),
        ".dark:root": roleVariables("dark"),
      });
    }),
  ],
};
