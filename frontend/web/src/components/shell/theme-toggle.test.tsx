import { describe, expect, test } from "bun:test";

import { renderShell } from "./test-utils";
import { ThemeToggle } from "./theme-toggle";

/**
 * Przełącznik motywu renderuje oba przyciski; widoczny wybiera CSS po klasie
 * `dark` na <html>, więc markup serwera zgadza się z motywem z ciasteczka.
 */
describe("ThemeToggle", () => {
  test("offers the light theme in dark mode and the dark theme in light mode", () => {
    const html = renderShell(<ThemeToggle />);

    expect(html).toContain('aria-label="Włącz jasny motyw"');
    expect(html).toContain('aria-label="Włącz ciemny motyw"');
    // Słońce widać tylko w ciemnym motywie, księżyc tylko w jasnym.
    expect(html).toMatch(/hidden dark:inline-flex[^"]*" type="button"/);
    expect(html).toMatch(/dark:hidden[^"]*" type="button"/);
  });

  test("uses real buttons with English labels on the English site", () => {
    const html = renderShell(<ThemeToggle />, "en");

    expect(html.match(/<button/g)).toHaveLength(2);
    expect(html).toContain('aria-label="Switch to light theme"');
    expect(html).toContain('aria-label="Switch to dark theme"');
  });
});
