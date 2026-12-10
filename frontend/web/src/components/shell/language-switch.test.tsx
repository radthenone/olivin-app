import { describe, expect, mock, test } from "bun:test";

const actualNavigation = await import("next/navigation");

mock.module("next/navigation", () => ({
  ...actualNavigation,
  usePathname: () => "/pl/products/gold-ring",
}));

const { LanguageSwitch } = await import("./language-switch");
const { renderShell } = await import("./test-utils");

/**
 * Przełącznik języka prowadzi do tej samej trasy w drugim języku
 * (`/pl/…` ↔ `/en/…`), a bieżący język oznacza bez linku.
 */
describe("LanguageSwitch", () => {
  test("segments mark the current language and link the other to the same route", () => {
    const html = renderShell(<LanguageSwitch variant="segments" />);

    expect(html).toContain('aria-current="true"');
    expect(html).toMatch(
      /<span aria-current="true"[^>]*lang="pl"[^>]*>PL<\/span>/,
    );
    expect(html).toContain('href="/en/products/gold-ring"');
    expect(html).toContain('aria-label="English"');
    expect(html).toMatch(/<a [^>]*lang="en"[^>]*>EN<\/a>/);
    expect(html).not.toContain('href="/pl/products/gold-ring"');
  });

  test("compact variant shows the current language and switches to the other", () => {
    const html = renderShell(<LanguageSwitch variant="compact" />);

    expect(html).toContain('aria-label="Zmień język na English"');
    expect(html).toContain('href="/en/products/gold-ring"');
    expect(html).toMatch(/>PL<\/a>/);
  });
});
