import { beforeEach, describe, expect, mock, test } from "bun:test";
import type { Favorite, ProductList } from "@olivin/api/generated/apps/schemas";

import {
  createMemoryGuestFavoritesStorage,
  readGuestCartToken,
  writeGuestCartToken,
} from "./guest-favorites";

const favoritesListCalls: Array<{ params: unknown; options: unknown }> = [];
const productsListCalls: Array<{ params: unknown; options: unknown }> = [];
const cartItemsCreateCalls: Array<{ data: unknown; options: unknown }> = [];

let mockFavoritesPages: Record<
  number,
  { next: string | null; results: Favorite[] }
> = {};
let mockProductsResultBySlug: Record<string, ProductList> = {};
let mockCartTokenResponse: string | null = "new-guest-cart-token";

mock.module("@olivin/api/generated/apps/favorites/favorites", () => ({
  favoritesList: async (params: { page?: number }, options: unknown) => {
    favoritesListCalls.push({ params, options });
    const page = params?.page ?? 1;
    const entry = mockFavoritesPages[page] ?? { next: null, results: [] };
    return {
      status: 200,
      headers: new Headers(),
      data: {
        count: Object.values(mockFavoritesPages).reduce(
          (sum, p) => sum + p.results.length,
          0,
        ),
        next: entry.next,
        previous: null,
        results: entry.results,
      },
    };
  },
  getFavoritesListQueryKey: (params?: unknown) => [
    "/favorites/",
    ...(params ? [params] : []),
  ],
  useFavoritesDestroy: () => ({
    mutateAsync: async () => ({ status: 204 }),
    isPending: false,
  }),
}));

mock.module("@olivin/api/generated/apps/products/products", () => ({
  productsList: async (params: { slug?: string }, options: unknown) => {
    productsListCalls.push({ params, options });
    const slugs = (params.slug ?? "").split(",").filter(Boolean);
    const results = slugs
      .map((s) => mockProductsResultBySlug[s])
      .filter((item): item is ProductList => Boolean(item));
    return {
      status: 200,
      headers: new Headers(),
      data: {
        count: results.length,
        next: null,
        previous: null,
        results,
      },
    };
  },
  getProductsListQueryKey: (params?: unknown) => [
    "/products/",
    ...(params ? [params] : []),
  ],
}));

mock.module("@olivin/api/generated/apps/cart/cart", () => ({
  cartItemsCreate: async (data: unknown, options: unknown) => {
    cartItemsCreateCalls.push({ data, options });
    return {
      status: 201,
      headers: new Headers(),
      data: {
        cartToken: mockCartTokenResponse,
        items: [],
        itemCount: 1,
      },
    };
  },
  getCartItemsCreateMutationKey: () => ["cartItemsCreate"],
}));

const { fetchAllFavorites, fetchGuestFavoriteProducts } =
  await import("./use-favorites");
const { cartItemsCreate } =
  await import("@olivin/api/generated/apps/cart/cart");

describe("use-favorites helpers", () => {
  beforeEach(() => {
    favoritesListCalls.length = 0;
    productsListCalls.length = 0;
    cartItemsCreateCalls.length = 0;
    mockFavoritesPages = {};
    mockProductsResultBySlug = {};
    mockCartTokenResponse = "new-guest-cart-token";
  });

  test("fetchAllFavorites fetches subsequent pages when next is present", async () => {
    mockFavoritesPages = {
      1: {
        next: "https://api.example.com/favorites/?page=2",
        results: [
          {
            id: "fav-1",
            createdAt: "2026-12-01T00:00:00Z",
            product: {
              id: "p1",
              name: "Ring 1",
              slug: "ring-1",
              cheapestVariant: null,
              variantCount: 1,
            },
          },
        ],
      },
      2: {
        next: null,
        results: [
          {
            id: "fav-2",
            createdAt: "2026-12-02T00:00:00Z",
            product: {
              id: "p2",
              name: "Ring 2",
              slug: "ring-2",
              cheapestVariant: null,
              variantCount: 1,
            },
          },
        ],
      },
    };

    const response = await fetchAllFavorites("PLN");

    expect(favoritesListCalls).toHaveLength(2);
    expect(response.data.results.map((r) => r.product.slug)).toEqual([
      "ring-1",
      "ring-2",
    ]);
  });

  test("fetchGuestFavoriteProducts splits > 100 slugs into chunks and preserves order", async () => {
    const slugs = Array.from({ length: 120 }, (_, i) => `slug-${i}`);
    for (const slug of slugs) {
      mockProductsResultBySlug[slug] = {
        id: `id-${slug}`,
        name: `Product ${slug}`,
        slug,
        cheapestVariant: null,
        variantCount: 1,
      } as unknown as ProductList;
    }

    const result = await fetchGuestFavoriteProducts(slugs, "EUR");

    expect(productsListCalls).toHaveLength(2);
    expect(result).toHaveLength(120);
    expect(result[0].slug).toBe("slug-0");
    expect(result[119].slug).toBe("slug-119");
  });

  test("guest cart token round-trip stores token from response and sends X-Cart-Token", async () => {
    const storage = createMemoryGuestFavoritesStorage();
    expect(readGuestCartToken(storage)).toBeNull();

    const firstRes = await cartItemsCreate(
      { variant: "v1", quantity: 1 },
      undefined,
    );
    if (firstRes.data.cartToken) {
      writeGuestCartToken(firstRes.data.cartToken, storage);
    }
    expect(readGuestCartToken(storage)).toBe("new-guest-cart-token");

    const token = readGuestCartToken(storage);
    await cartItemsCreate(
      { variant: "v2", quantity: 1 },
      token ? { headers: { "X-Cart-Token": token } } : undefined,
    );

    expect(cartItemsCreateCalls).toHaveLength(2);
    expect(cartItemsCreateCalls[1].options).toEqual({
      headers: { "X-Cart-Token": "new-guest-cart-token" },
    });
  });
});
