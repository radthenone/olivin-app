import { describe, expect, test } from "bun:test";

import tokens from "@olivin/tokens";

import { buildTokensCss } from "./generate-tokens-css.mjs";

/**
 * Adapter tokenów musi wystawić semantyczne nazwy shadcn, ale każda z nich
 * pochodzi z ról `@olivin/tokens` — komponent nie może nosić własnego koloru.
 * Test wiąże oba zbiory, więc zmiana palety automatycznie zmienia motyw, a
 * wpisanie literału w adapterze czerwieni ten test.
 */
describe("buildTokensCss", () => {
  test("maps every semantic role to a mode variable", () => {
    const css = buildTokensCss(tokens);

    for (const name of Object.keys(tokens.roles.light)) {
      expect(css).toContain(`--color-${name}: var(--${name});`);
    }
  });

  test("declares light roles on :root and dark roles on .dark", () => {
    const css = buildTokensCss(tokens);
    const root = css.slice(css.indexOf(":root {"), css.indexOf(".dark {"));
    const dark = css.slice(css.indexOf(".dark {"));

    for (const [name, value] of Object.entries(tokens.roles.light)) {
      expect(root).toContain(`  --${name}: ${value};`);
    }
    for (const [name, value] of Object.entries(tokens.roles.dark)) {
      expect(dark).toContain(`  --${name}: ${value};`);
    }
  });

  test("lets the dark variant follow the .dark class", () => {
    const css = buildTokensCss(tokens);

    expect(css).toContain("@custom-variant dark (&:where(.dark, .dark *));");
  });

  test("resets the default Tailwind palette before the token colors", () => {
    const css = buildTokensCss(tokens);

    expect(css).toContain("@theme {\n  --color-*: initial;\n");
  });

  test("keeps the raw token scales available to Tailwind", () => {
    const css = buildTokensCss(tokens);

    expect(css).toContain(
      `--color-olivine-500: ${tokens.colors.olivine[500]};`,
    );
    expect(css).toContain(`--color-brand-600: ${tokens.colors.brand[600]};`);
    expect(css).toContain(`--radius-md: ${tokens.borderRadius.md};`);
  });

  test("binds display and body faces to next/font variables", () => {
    const css = buildTokensCss(tokens);

    expect(css).toContain(
      `--font-display: var(--font-playfair-display, ${tokens.fontFamily.display.join(", ")});`,
    );
    expect(css).toContain(
      `--font-body: var(--font-inter, ${tokens.fontFamily.body.join(", ")});`,
    );
  });

  test("emits the hero display size with its line height", () => {
    const css = buildTokensCss(tokens);

    expect(css).toContain(`--text-display: ${tokens.fontSize.display[0]};`);
    expect(css).toContain(
      `--text-display--line-height: ${tokens.fontSize.display[1]};`,
    );
  });
});
