import { mock } from "bun:test";

let mockCookies: Record<string, { value: string }> = {};

mock.module("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => mockCookies[name],
  }),
  cacheLife: () => {},
  cacheTag: () => {},
}));
import { afterEach, beforeEach, describe, expect, test } from "bun:test";

import {
  getRequestCurrency,
  getRequestDeliveryCountry,
  fetchCategoriesTree,
  fetchCategory,
  fetchCollection,
  fetchProductsList,
  getProductPrice,
} from "./catalog-api";

const originalFetch = globalThis.fetch;
const originalEnv = process.env.CATALOG_API_URL;

describe("catalog server transport", () => {
  beforeEach(() => {
    process.env.CATALOG_API_URL = "http://catalog.internal:8020";
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    if (originalEnv !== undefined) {
      process.env.CATALOG_API_URL = originalEnv;
    } else {
      delete process.env.CATALOG_API_URL;
    }
  });

  describe("getRequestCurrency and getRequestDeliveryCountry", () => {
    test("returns EUR and country when delivery_country cookie is an EU country other than PL", async () => {
      mockCookies = { delivery_country: { value: "DE" } };
      expect(await getRequestCurrency()).toBe("EUR");
      expect(await getRequestDeliveryCountry()).toBe("DE");
    });

    test("returns PLN and PL when delivery_country cookie is PL", async () => {
      mockCookies = { delivery_country: { value: "PL" } };
      expect(await getRequestCurrency()).toBe("PLN");
      expect(await getRequestDeliveryCountry()).toBe("PL");
    });

    test("returns PLN and null when delivery_country is not an EU country", async () => {
      mockCookies = { delivery_country: { value: "US" } };
      expect(await getRequestCurrency()).toBe("PLN");
      expect(await getRequestDeliveryCountry()).toBeNull();
    });

    test("ignores the currency cookie when delivery_country is not set", async () => {
      mockCookies = { currency: { value: "EUR" } };
      expect(await getRequestCurrency()).toBe("PLN");
      expect(await getRequestDeliveryCountry()).toBeNull();
    });

    test("defaults to PLN and null when neither cookie is set", async () => {
      mockCookies = {};
      expect(await getRequestCurrency()).toBe("PLN");
      expect(await getRequestDeliveryCountry()).toBeNull();
    });
  });

  test("fetches product with language and currency query parameters", async () => {
    let requestedUrl = "";
    globalThis.fetch = (async (input) => {
      requestedUrl = String(input);
      return new Response(
        JSON.stringify({
          id: "1",
          slug: "ring",
          name: "Pierścionek",
          variants: [],
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    }) as typeof fetch;

    const product = await getProductPrice("ring", "pl", "PLN");

    expect(requestedUrl).toBe(
      "http://catalog.internal:8020/products/ring/?lang=pl&currency=PLN",
    );
    expect(product?.slug).toBe("ring");
  });

  test("returns null when catalog responds with 404", async () => {
    globalThis.fetch = (async () => {
      return new Response("Nie znaleziono", { status: 404 });
    }) as typeof fetch;

    const product = await getProductPrice("nieznany", "pl", "PLN");
    expect(product).toBeNull();
  });

  test("throws an error on non-404 unexpected status code", async () => {
    globalThis.fetch = (async () => {
      return new Response("Internal Server Error", { status: 500 });
    }) as typeof fetch;

    await expect(getProductPrice("ring", "pl", "PLN")).rejects.toThrow(
      "Katalog odpowiedział statusem 500.",
    );
  });

  test.each(["../x.y", "a/b", "złoty"])(
    "returns null for the slug %p without calling the catalog",
    async (slug: string) => {
      let calls = 0;
      globalThis.fetch = (async () => {
        calls += 1;
        return new Response("{}", { status: 200 });
      }) as typeof fetch;

      expect(await getProductPrice(slug, "pl", "PLN")).toBeNull();
      expect(calls).toBe(0);
    },
  );

  test("fetches products list with page and category", async () => {
    let requestedUrl = "";
    globalThis.fetch = (async (input) => {
      requestedUrl = String(input);
      return new Response(
        JSON.stringify({
          count: 1,
          results: [
            {
              id: "1",
              slug: "ring",
              name: "Pierścionek",
            },
          ],
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    }) as typeof fetch;

    const list = await fetchProductsList(
      { page: 2, category: "pierscionki" },
      "pl",
    );

    expect(requestedUrl).toContain("/products/");
    expect(requestedUrl).toContain("page=2");
    expect(requestedUrl).toContain("category=pierscionki");
    expect(requestedUrl).toContain("lang=pl");
    expect(list?.count).toBe(1);
  });

  test("returns null for a products list page out of range (404)", async () => {
    globalThis.fetch = (async () =>
      new Response('{"detail":"Invalid page."}', {
        status: 404,
      })) as typeof fetch;

    expect(await fetchProductsList({ page: 999 }, "pl")).toBeNull();
  });

  test("throws when the products list fails with a server error", async () => {
    globalThis.fetch = (async () =>
      new Response("{}", { status: 503 })) as typeof fetch;

    await expect(fetchProductsList({ page: 1 }, "pl")).rejects.toThrow("503");
  });

  test("returns empty list if category or collection has invalid slug", async () => {
    let calls = 0;
    globalThis.fetch = (async () => {
      calls += 1;
      return new Response("{}", { status: 200 });
    }) as typeof fetch;

    const res1 = await fetchProductsList({ category: "../invalid" }, "pl");
    expect(res1).toEqual({ count: 0, results: [] });

    const res2 = await fetchProductsList({ collection: "nie/poprawny" }, "pl");
    expect(res2).toEqual({ count: 0, results: [] });

    expect(calls).toBe(0);
  });

  test("fetches categories tree with language", async () => {
    let requestedUrl = "";
    globalThis.fetch = (async (input) => {
      requestedUrl = String(input);
      return new Response(
        JSON.stringify([
          { id: "1", name: "Pierścionki", slug: "pierscionki", children: [] },
        ]),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    }) as typeof fetch;

    const tree = await fetchCategoriesTree("en");
    expect(requestedUrl).toBe(
      "http://catalog.internal:8020/categories/?lang=en",
    );
    expect(tree).toHaveLength(1);
    expect(tree[0].slug).toBe("pierscionki");
  });

  test("fetches single category and returns null on 404 or invalid slug", async () => {
    let requestedUrl = "";
    globalThis.fetch = (async (input) => {
      requestedUrl = String(input);
      return new Response(
        JSON.stringify({
          id: "1",
          name: "Pierścionki",
          slug: "pierscionki",
          children: [],
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    }) as typeof fetch;

    const cat = await fetchCategory("pierscionki", "pl");
    expect(requestedUrl).toBe(
      "http://catalog.internal:8020/categories/pierscionki/?lang=pl",
    );
    expect(cat?.slug).toBe("pierscionki");

    expect(await fetchCategory("../invalid", "pl")).toBeNull();
  });

  test("fetches single collection and returns null on 404 or invalid slug", async () => {
    let requestedUrl = "";
    globalThis.fetch = (async (input) => {
      requestedUrl = String(input);
      return new Response(
        JSON.stringify({
          id: "1",
          name: "Lato 2026",
          slug: "lato-2026",
          description: "Letnia kolekcja",
          isLimited: false,
          productCount: 5,
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    }) as typeof fetch;

    const col = await fetchCollection("lato-2026", "pl");
    expect(requestedUrl).toBe(
      "http://catalog.internal:8020/collections/lato-2026/?lang=pl",
    );
    expect(col?.slug).toBe("lato-2026");

    expect(await fetchCollection("../invalid", "pl")).toBeNull();
  });

  test("passes all filter, search and sort parameters in products list query", async () => {
    let requestedUrl = "";
    globalThis.fetch = (async (input) => {
      requestedUrl = String(input);
      return new Response(JSON.stringify({ count: 0, results: [] }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    }) as typeof fetch;

    await fetchProductsList(
      {
        page: 1,
        pageSize: 12,
        category: "pierscionki",
        collection: "lato-2026",
        material: "gold",
        fineness: "585",
        metalColor: "rose",
        stone: "ruby",
        size: "16",
        length: "45",
        priceMin: 10000,
        priceMax: 50000,
        search: "rubin",
        ordering: "price",
      },
      "pl",
    );

    const url = new URL(requestedUrl);
    expect(url.searchParams.get("category")).toBe("pierscionki");
    expect(url.searchParams.get("collection")).toBe("lato-2026");
    expect(url.searchParams.get("material")).toBe("gold");
    expect(url.searchParams.get("fineness")).toBe("585");
    expect(url.searchParams.get("metalColor")).toBe("rose");
    expect(url.searchParams.get("stone")).toBe("ruby");
    expect(url.searchParams.get("size")).toBe("16");
    expect(url.searchParams.get("length")).toBe("45");
    expect(url.searchParams.get("priceMin")).toBe("10000");
    expect(url.searchParams.get("priceMax")).toBe("50000");
    expect(url.searchParams.get("search")).toBe("rubin");
    expect(url.searchParams.get("ordering")).toBe("price");
  });

  test("treats 400 from catalog as empty list, 404 as null and rethrows 5xx/429", async () => {
    const respondWith = (status: number) => {
      globalThis.fetch = (async () =>
        new Response(JSON.stringify({ detail: "x" }), {
          status,
          headers: { "content-type": "application/json" },
        })) as typeof fetch;
    };

    respondWith(400);
    expect(await fetchProductsList({ priceMin: 1 }, "pl")).toEqual({
      count: 0,
      results: [],
    });

    respondWith(404);
    expect(await fetchProductsList({ page: 99 }, "pl")).toBeNull();

    for (const status of [429, 500, 503]) {
      respondWith(status);
      await expect(fetchProductsList({}, "pl")).rejects.toThrow(
        `Katalog odpowiedział statusem ${status}.`,
      );
    }
  });
});
