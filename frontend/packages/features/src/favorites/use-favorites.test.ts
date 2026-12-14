import { describe, expect, test } from "bun:test";
import type {
  favoritesList,
  favoritesListResponse,
} from "@olivin/api/generated/apps/favorites/favorites";
import type {
  productsList,
  productsListResponse,
} from "@olivin/api/generated/apps/products/products";
import type {
  cartItemsCreate,
  cartItemsCreateResponse,
} from "@olivin/api/generated/apps/cart/cart";
import type {
  Cart,
  Favorite,
  ProductList,
} from "@olivin/api/generated/apps/schemas";

import {
  createMemoryGuestFavoritesStorage,
  readGuestCartToken,
} from "./guest-favorites";
import {
  addFavoriteToCartItem,
  fetchAllFavorites,
  fetchGuestFavoriteProducts,
} from "./use-favorites";

describe("use-favorites helpers", () => {
  test("fetchAllFavorites fetches subsequent pages when next is present", async () => {
    const calls: Array<{ page?: number }> = [];
    const pages: Record<number, { next: string | null; results: Favorite[] }> =
      {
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

    const mockFetchPage: typeof favoritesList = async (params) => {
      const page = params?.page ?? 1;
      calls.push({ page });
      const entry = pages[page] ?? { next: null, results: [] };
      return {
        status: 200,
        headers: new Headers(),
        data: {
          count: 2,
          next: entry.next,
          previous: null,
          results: entry.results,
        },
      } satisfies favoritesListResponse;
    };

    const response = await fetchAllFavorites("PLN", undefined, mockFetchPage);

    expect(calls).toEqual([{ page: 1 }, { page: 2 }]);
    expect(response.data.results.map((r) => r.product.slug)).toEqual([
      "ring-1",
      "ring-2",
    ]);
  });

  test("fetchGuestFavoriteProducts splits > 100 slugs into chunks and preserves order", async () => {
    const slugs = Array.from({ length: 120 }, (_, i) => `slug-${i}`);
    const productsBySlug: Record<string, ProductList> = {};
    for (const slug of slugs) {
      productsBySlug[slug] = {
        id: `id-${slug}`,
        name: `Product ${slug}`,
        slug,
        cheapestVariant: null,
        variantCount: 1,
      } as unknown as ProductList;
    }

    const calls: number[] = [];
    const mockFetchProducts: typeof productsList = async (params) => {
      const chunk = (params?.slug ?? "").split(",").filter(Boolean);
      calls.push(chunk.length);
      const results = chunk
        .map((s) => productsBySlug[s])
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
      } satisfies productsListResponse;
    };

    const result = await fetchGuestFavoriteProducts(
      slugs,
      "EUR",
      undefined,
      mockFetchProducts,
    );

    expect(calls).toEqual([100, 20]);
    expect(result).toHaveLength(120);
    expect(result[0].slug).toBe("slug-0");
    expect(result[119].slug).toBe("slug-119");
  });

  test("addFavoriteToCartItem stores guest cartToken and sends X-Cart-Token on next call", async () => {
    const storage = createMemoryGuestFavoritesStorage();
    const optionsLog: Array<unknown> = [];

    const mockCreateCartItem: typeof cartItemsCreate = async (
      _data,
      options,
    ) => {
      optionsLog.push(options);
      return {
        status: 201,
        headers: new Headers(),
        data: {
          cartToken: "guest-cart-token-1",
          items: [],
          itemCount: 1,
        } as unknown as Cart,
      } satisfies cartItemsCreateResponse;
    };

    await addFavoriteToCartItem("variant-1", {
      isAuthenticated: false,
      guestStorage: storage,
      createCartItem: mockCreateCartItem,
    });
    expect(readGuestCartToken(storage)).toBe("guest-cart-token-1");

    await addFavoriteToCartItem("variant-2", {
      isAuthenticated: false,
      guestStorage: storage,
      createCartItem: mockCreateCartItem,
    });

    expect(optionsLog).toEqual([
      undefined,
      { headers: { "X-Cart-Token": "guest-cart-token-1" } },
    ]);
  });
});
