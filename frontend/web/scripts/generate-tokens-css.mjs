// Adapter tokenów dla Tailwinda v4.
//
// Mobile stoi na Tailwindzie v3, gdzie tokeny wstrzykuje się obiektem w
// tailwind.config.js. Web stoi na v4, gdzie motyw deklaruje się w CSS blokiem
// @theme. Wspólny preset między tymi wersjami nie istnieje — wspólne jest
// źródło danych, a każda aplikacja ma własny cienki adapter.
// Patrz docs/adr/0002-tokeny-designu-jako-obiekt-typescript.md
//
// Uruchamiane przez `bun run tokens`. Wynik jest commitowany, żeby budowanie nie
// zależało od kolejności kroków.

import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import tokens from "@olivin/tokens";

const here = dirname(fileURLToPath(import.meta.url));
const outputPath = join(here, "..", "app", "tokens.css");

/**
 * Zmienne, pod którymi `next/font` wystawia krój na `<html>` (ustawia je
 * `app/[locale]/layout.tsx`). Stos z pakietu zostaje zapasem, gdy zmiennej brak.
 */
const WEB_FONT_VARIABLES = {
  display: "--font-playfair-display",
  body: "--font-inter",
};

/**
 * Wypisuje role jednego trybu jako zmienne CSS bez prefiksu `--color-`.
 *
 * Args:
 *   roles: Mapa nazwa roli → kolor z `@olivin/tokens`.
 *
 * Returns:
 *   Linie deklaracji z wcięciem.
 */
function roleDeclarations(roles) {
  return Object.entries(roles).map(([name, value]) => {
    if (!value) {
      throw new Error(`Brak tokenu koloru dla roli "${name}".`);
    }
    return `  --${name}: ${value};`;
  });
}

/** Buduje zawartość `app/tokens.css`. Czysta funkcja — testowana bez zapisu. */
export function buildTokensCss(palette) {
  const lines = [];

  for (const [scale, shades] of Object.entries(palette.colors)) {
    for (const [shade, value] of Object.entries(shades)) {
      lines.push(`  --color-${scale}-${shade}: ${value};`);
    }
  }

  for (const [name, stack] of Object.entries(palette.fontFamily)) {
    const families = stack.join(", ");
    const face = WEB_FONT_VARIABLES[name];
    lines.push(
      `  --font-${name}: ${face ? `var(${face}, ${families})` : families};`,
    );
  }

  for (const [name, [size, lineHeight]] of Object.entries(palette.fontSize)) {
    lines.push(`  --text-${name}: ${size};`);
    lines.push(`  --text-${name}--line-height: ${lineHeight};`);
  }

  for (const [name, value] of Object.entries(palette.fontWeight)) {
    lines.push(`  --font-weight-${name}: ${value};`);
  }

  for (const [name, value] of Object.entries(palette.borderRadius)) {
    lines.push(`  --radius-${name}: ${value};`);
  }

  for (const [name, value] of Object.entries(palette.boxShadow)) {
    lines.push(`  --shadow-${name}: ${value};`);
  }

  for (const [name, value] of Object.entries(palette.screens)) {
    lines.push(`  --breakpoint-${name}: ${value};`);
  }

  for (const [name, value] of Object.entries(palette.spacing)) {
    lines.push(`  --spacing-${name}: ${value};`);
  }

  return [
    "/* Wygenerowane z @olivin/tokens przez scripts/generate-tokens-css.mjs.",
    "   Nie edytuj ręcznie — zmieniaj wartości w pakiecie tokenów. */",
    "@theme {",
    // Wyłącza domyślną paletę Tailwinda (bg-red-500, text-white) — kolory
    // istnieją tylko te, które przychodzą z tokenów.
    "  --color-*: initial;",
    ...lines,
    "}",
    "",
    // Semantyczne role shadcn wskazują zmienne trybu, a nie wartości — dzięki
    // `inline` klasa `bg-primary` czyta `var(--primary)` i przełącza się z `.dark`.
    "@theme inline {",
    ...Object.keys(palette.roles.light).map(
      (name) => `  --color-${name}: var(--${name});`,
    ),
    "}",
    "",
    "@custom-variant dark (&:where(.dark, .dark *));",
    "",
    ":root {",
    ...roleDeclarations(palette.roles.light),
    "}",
    "",
    ".dark {",
    ...roleDeclarations(palette.roles.dark),
    "}",
    "",
  ].join("\n");
}

const isMain =
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMain) {
  const contents = buildTokensCss(tokens);
  writeFileSync(outputPath, contents, "utf8");
  const count = contents
    .split("\n")
    .filter((line) => line.includes(":")).length;
  console.log(`Zapisano ${count} tokenów do ${outputPath}`);
}
