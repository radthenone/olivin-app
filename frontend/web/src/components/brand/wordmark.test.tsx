import { describe, expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";

import { Wordmark } from "./wordmark";

describe("Wordmark", () => {
  test("renders one accessible name and both theme glyphs", () => {
    // Czytnik ekranu ma usłyszeć „Olivin” raz, a nie znak i „livin” osobno.
    const html = renderToStaticMarkup(<Wordmark className="text-2xl" />);

    expect(html).toContain('role="img"');
    expect(html).toContain('aria-label="Olivin"');
    expect(html).toContain("text-2xl");
    expect(html).toContain('src="/brand/glyph-on-light.svg"');
    expect(html).toContain('src="/brand/glyph-on-dark.svg"');
    expect(html.match(/aria-hidden="true"/g)).toHaveLength(3);
  });
});
