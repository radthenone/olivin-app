import { beforeEach, describe, expect, mock, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";

import type {
  Collection,
  PaginatedCollectionList,
  Promotion,
} from "@olivin/api/generated/apps/schemas";
import messages from "@olivin/i18n/messages/pl.json";

const actualNavigation = await import("next/navigation");
const actualCatalogApi = await import("@/lib/catalog-api");

class NotFoundSignal extends Error {}

/** Tłumacz z katalogu pl; klucze z kropkami jak w `getTranslations`. */
function translate(key: string, values?: Record<string, unknown>): string {
  let node: unknown = messages;
  for (const part of key.split(".")) {
    node = (node as Record<string, unknown>)[part];
  }
  let text = String(node);
  if (values) {
    for (const [k, v] of Object.entries(values)) {
      text = text.replace(`{${k}}`, String(v));
    }
  }
  return text;
}

let apiResponse: PaginatedCollectionList | null = null;
let promotionsResponse: Promotion[] = [];
let promotionsError: Error | null = null;
let apiRequest: { params: unknown; locale: string } | undefined;

mock.module("next/navigation", () => ({
  ...actualNavigation,
  notFound: (): never => {
    throw new NotFoundSignal();
  },
}));

mock.module("@/lib/catalog-api", () => ({
  ...actualCatalogApi,
  getCollectionsListForPage: async (params: unknown, locale: string) => {
    apiRequest = { params, locale };
    return apiResponse;
  },
  getPromotionsListForPage: async () => {
    if (promotionsError) {
      throw promotionsError;
    }
    return promotionsResponse;
  },
}));

// Mocki częściowe: strona używa tylko `getTranslations` i `Pagination`.
mock.module("next-intl/server", () => ({
  getTranslations: async () => translate,
}));

mock.module("@/components/catalog/pagination", () => ({
  Pagination: () => null,
}));

const { default: CollectionsPage } =
  await import("../../../app/[locale]/collections/page");

const winter: Collection = {
  id: "1",
  name: "Zimowa",
  slug: "winter",
  description: "Kolekcja na sezon zimowy",
  isLimited: true,
  productCount: 4,
};

const bridal: Collection = {
  id: "2",
  name: "Ślubna",
  slug: "bridal",
  description: "",
  isLimited: false,
  productCount: 2,
};

/** Renderuje stronę kolekcji i zwraca jej HTML. */
async function renderPage(
  locale: string,
  searchParams: Record<string, string | undefined> = {},
): Promise<string> {
  const element = await CollectionsPage({
    params: Promise.resolve({ locale }),
    searchParams: Promise.resolve(searchParams),
  });
  return renderToStaticMarkup(element);
}

/** Strona kolekcji: lista z API, stan pusty i brak listy (404). */
describe("CollectionsPage", () => {
  beforeEach(() => {
    apiResponse = null;
    promotionsResponse = [];
    promotionsError = null;
    apiRequest = undefined;
  });

  test("links every collection tile to its collection page", async () => {
    apiResponse = { count: 2, results: [winter, bridal] };

    const html = await renderPage("pl");

    expect(html).toContain('href="/pl/collections/winter"');
    expect(html).toContain('href="/pl/collections/bridal"');
    expect(html.match(/href="\/pl\/collections\//g)).toHaveLength(2);
    expect(html).toContain("Zimowa");
    expect(html).toContain("Ślubna");

    const winterHref = html.indexOf('href="/pl/collections/winter"');
    const winterEnd = html.indexOf("</li>", winterHref);
    expect(html.slice(winterHref, winterEnd)).toContain("Limitowana");
  });

  test("renders promotion discount label on matching collection tiles", async () => {
    apiResponse = { count: 2, results: [winter, bridal] };
    promotionsResponse = [
      {
        id: "promo-1",
        name: "Zimowa -20%",
        kind: "percent",
        value: 20,
        currency: "PLN",
        wholeCatalog: false,
        products: [],
        collections: ["1"],
        categories: [],
        startsAt: "2026-01-01T00:00:00Z",
        endsAt: null,
        minCartValue: null,
        requiresPremium: false,
      },
      {
        id: "promo-2",
        name: "Ślubna VIP",
        kind: "percent",
        value: 15,
        currency: "PLN",
        wholeCatalog: false,
        products: [],
        collections: ["2"],
        categories: [],
        startsAt: "2026-01-01T00:00:00Z",
        endsAt: null,
        minCartValue: null,
        requiresPremium: true,
      },
    ];

    const html = await renderPage("pl");

    const winterHref = html.indexOf('href="/pl/collections/winter"');
    const winterEnd = html.indexOf("</li>", winterHref);
    const winterTile = html.slice(winterHref, winterEnd);

    const bridalHref = html.indexOf('href="/pl/collections/bridal"');
    const bridalEnd = html.indexOf("</li>", bridalHref);
    const bridalTile = html.slice(bridalHref, bridalEnd);

    expect(winterTile).toContain("Limitowana");
    expect(winterTile).toContain("do −20%");
    expect(bridalTile).not.toContain("do −15%");
  });

  test("renders the eyebrow and heading from the messages", async () => {
    apiResponse = { count: 0, results: [] };

    const html = await renderPage("pl");

    expect(html).toContain("Odkrywaj");
    expect(html).toContain("Kolekcje");
  });

  test("asks the API for the first page with the page size of 24", async () => {
    apiResponse = { count: 0, results: [] };

    await renderPage("pl");

    expect(apiRequest).toEqual({
      params: { page: 1, pageSize: 24 },
      locale: "pl",
    });
  });

  test("passes the page number from the query to the API", async () => {
    apiResponse = { count: 30, results: [winter] };

    await renderPage("pl", { page: "2" });

    expect(apiRequest).toEqual({
      params: { page: 2, pageSize: 24 },
      locale: "pl",
    });
  });

  test("shows the empty state when the API has no collections", async () => {
    apiResponse = { count: 0, results: [] };

    const html = await renderPage("pl");

    expect(html).toContain("Brak kolekcji");
    expect(html).toContain('role="status"');
    expect(html).not.toContain("/pl/collections/");
  });

  test("calls notFound when the API returns no list", async () => {
    apiResponse = null;

    await expect(renderPage("pl")).rejects.toBeInstanceOf(NotFoundSignal);
  });

  test("calls notFound for an unsupported locale", async () => {
    apiResponse = { count: 0, results: [] };

    await expect(renderPage("de")).rejects.toBeInstanceOf(NotFoundSignal);
    expect(apiRequest).toBeUndefined();
  });

  test("renders collection tiles even when fetching promotions fails", async () => {
    apiResponse = { count: 1, results: [winter] };
    promotionsError = new Error("Promotions service unavailable");

    const html = await renderPage("pl");

    expect(html).toContain('href="/pl/collections/winter"');
    expect(html).toContain("Zimowa");
    expect(html).toContain("Limitowana");
    expect(html).not.toContain("bg-primary");
  });
});
