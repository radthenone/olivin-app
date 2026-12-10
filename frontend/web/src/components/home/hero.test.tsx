import { describe, expect, test } from "bun:test";

import { renderShell } from "@/components/shell/test-utils";

import { Hero } from "./hero";

/**
 * Hero strony głównej (#496): wordmark jako jedyny `h1`, zdjęcie z art
 * direction (pionowe < 640, szerokie ≥ 640) i CTA do kolekcji w języku strony.
 */
describe("Hero", () => {
  test("renders the wordmark heading, slogan and the collections link in Polish", () => {
    const html = renderShell(<Hero />);

    expect(html.match(/<h1/g)).toHaveLength(1);
    const heading = html.match(/<h1>([\s\S]*?)<\/h1>/)?.[1] ?? "";
    expect(heading).toContain('aria-label="Olivin"');
    expect(html).toContain("Blask oliwinu. <br");
    expect(html).toContain("Na zawsze Twój.");
    expect(html).toMatch(
      /<a [^>]*href="\/pl\/collections"[^>]*>Zobacz kolekcję<\/a>/,
    );
  });

  test("switches the portrait photo to the wide one from 640 px", () => {
    const html = renderShell(<Hero />);

    expect(html).toContain('media="(min-width: 640px)"');
    expect(html).toContain(
      '"/brand/hero-wide-1280.webp 1280w, /brand/hero-wide-1856.webp 1856w"',
    );
    expect(html).toContain('src="/brand/hero-portrait-461.webp"');
    expect(html).toContain('loading="eager"');
    expect(html).toContain(
      'alt="Kobieta w czarnej sukni ze złotym naszyjnikiem z zawieszką i pierścionkiem"',
    );
  });

  test("uses English texts on the English site", () => {
    const html = renderShell(<Hero />, "en");

    expect(html).toMatch(
      /href="\/en\/collections"[^>]*>View the collection<\/a>/,
    );
    expect(html).toContain("The glow of olivine.");
    expect(html).toContain(
      'alt="Woman in a black dress wearing a gold pendant necklace and a ring"',
    );
  });
});
