import { describe, expect, test } from "bun:test";
import type { Collection } from "@olivin/api/generated/apps/schemas";

import { renderShell } from "../shell/test-utils";

import { CollectionGrid } from "./collection-grid";

const collections: Collection[] = [
  {
    id: "1",
    name: "Zimowa",
    slug: "winter",
    description: "Kolekcja na sezon zimowy",
    isLimited: true,
    productCount: 4,
  },
  {
    id: "2",
    name: "Ślubna",
    slug: "bridal",
    description: "",
    isLimited: false,
    productCount: 2,
  },
];

/** Kafelki kolekcji: każdy to link do strony kolekcji, opis tylko gdy jest. */
describe("CollectionGrid", () => {
  test("links every tile to its collection page", () => {
    const html = renderShell(
      <CollectionGrid
        collections={collections}
        limitedLabel="Limitowana"
        locale="pl"
      />,
    );

    expect(html).toContain('href="/pl/collections/winter"');
    expect(html).toContain('href="/pl/collections/bridal"');
    expect(html).toContain("Zimowa");
    expect(html).toContain("Ślubna");
  });

  test("renders the description only for collections that have one", () => {
    const html = renderShell(
      <CollectionGrid
        collections={collections}
        limitedLabel="Limitowana"
        locale="pl"
      />,
    );

    const bridalHref = html.indexOf('href="/pl/collections/bridal"');
    const bridalEnd = html.indexOf("</li>", bridalHref);
    const bridalTile = html.slice(bridalHref, bridalEnd);

    expect(html).toContain("Kolekcja na sezon zimowy");
    expect(bridalTile).toContain("Ślubna");
    expect(bridalTile).not.toMatch(/<p[ >]/);
  });

  test("renders the limited label only for limited collections", () => {
    const html = renderShell(
      <CollectionGrid
        collections={collections}
        limitedLabel="Limitowana"
        locale="pl"
      />,
    );

    const winterHref = html.indexOf('href="/pl/collections/winter"');
    const winterEnd = html.indexOf("</li>", winterHref);
    const winterTile = html.slice(winterHref, winterEnd);

    const bridalHref = html.indexOf('href="/pl/collections/bridal"');
    const bridalEnd = html.indexOf("</li>", bridalHref);
    const bridalTile = html.slice(bridalHref, bridalEnd);

    expect(winterTile).toContain("Limitowana");
    expect(bridalTile).not.toContain("Limitowana");
  });
});
