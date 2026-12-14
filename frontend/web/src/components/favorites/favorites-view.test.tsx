import { beforeEach, describe, expect, mock, test } from "bun:test";
import type { FavoriteCardItem } from "@olivin/features/favorites";
import type { ProductVariant } from "@olivin/api/generated/apps/schemas";

const actualAuth = await import("@olivin/features/auth");
const actualFavorites = await import("@olivin/features/favorites");

let mockSession = {
  isAuthenticated: true,
  isChecking: false,
  user: { display: "Anna" } as { display: string } | null,
};

let mockFavoritesState: {
  items: FavoriteCardItem[];
  isLoading: boolean;
  isError: boolean;
  refetch: () => Promise<void>;
} = {
  items: [],
  isLoading: false,
  isError: false,
  refetch: async () => {},
};

let mockRemoveErrorSlug: string | null = null;

mock.module("@olivin/features/auth", () => ({
  ...actualAuth,
  useSession: () => mockSession,
}));

mock.module("@olivin/features/favorites", () => ({
  ...actualFavorites,
  useFavorites: () => mockFavoritesState,
  useRemoveFavorite: () => ({
    removeFavorite: async () => {},
    isPending: false,
    removeErrorSlug: mockRemoveErrorSlug,
    clearError: () => {},
  }),
  useAddFavoriteToCart: () => ({
    addToCart: async () => {},
    isPending: false,
    isError: false,
    reset: () => {},
  }),
}));

const { FavoritesView } = await import("./favorites-view");
const { renderShell } = await import("../shell/test-utils");

function makeItem(
  slug: string,
  name: string,
  variantCount: number,
  isAvailable = true,
): FavoriteCardItem {
  return {
    id: `id-${slug}`,
    name,
    slug,
    variantCount,
    cheapestVariant:
      variantCount > 0
        ? ({
            id: `var-${slug}`,
            sku: `SKU-${slug}`,
            isAvailable,
            isLowStock: false,
            available: isAvailable ? 3 : 0,
            price: { amount: 150000, currency: "PLN" },
            images: [
              {
                id: `img-${slug}`,
                altText: `${name} photo`,
                isPrimary: true,
                position: 1,
                urls: { "400": `https://cdn.example.com/${slug}.webp` },
              },
            ],
          } as unknown as ProductVariant)
        : null,
  };
}

describe("FavoritesView", () => {
  beforeEach(() => {
    mockSession = {
      isAuthenticated: true,
      isChecking: false,
      user: { display: "Anna" },
    };
    mockFavoritesState = {
      items: [],
      isLoading: false,
      isError: false,
      refetch: async () => {},
    };
    mockRemoveErrorSlug = null;
  });

  test("renders header and loading skeleton initially", () => {
    mockFavoritesState.isLoading = true;

    const html = renderShell(<FavoritesView />, "pl");

    expect(html).toContain("Ulubione");
    expect(html).toContain("Zapisane dla Ciebie");
    expect(html).toContain('aria-busy="true"');
  });

  test("renders empty state with continue shopping link", () => {
    const html = renderShell(<FavoritesView />, "pl");

    expect(html).toContain("Nie masz jeszcze ulubionych");
    expect(html).toContain("Kontynuuj zakupy");
    expect(html).toContain('href="/pl/products"');
  });

  test("renders guest sign-in prompt when unauthenticated", () => {
    mockSession = {
      isAuthenticated: false,
      isChecking: false,
      user: null,
    };

    const html = renderShell(<FavoritesView />, "pl");

    expect(html).toContain('href="/pl/login"');
    expect(html).toContain("Zaloguj się");
    expect(html).toContain("żeby zachować ulubione na wszystkich urządzeniach");
  });

  test("renders error state with retry button", () => {
    mockFavoritesState.isError = true;

    const html = renderShell(<FavoritesView />, "en");

    expect(html).toContain("Could not load favourites.");
    expect(html).toContain("Try again");
  });

  test("renders favorite cards with remove button, cart actions and remove error", () => {
    mockFavoritesState.items = [
      makeItem("gold-ring", "Pierścionek ze złota", 1, true),
      makeItem("silver-necklace", "Naszyjnik srebrny", 3, true),
      makeItem("sold-out-earrings", "Kolczyki perłowe", 1, false),
    ];
    mockRemoveErrorSlug = "gold-ring";

    const html = renderShell(<FavoritesView />, "pl");

    expect(html).toContain("Pierścionek ze złota");
    expect(html).toContain("Naszyjnik srebrny");
    expect(html).toContain("Kolczyki perłowe");
    expect(html).toContain('aria-label="Usuń z ulubionych"');
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain('href="/pl/products/silver-necklace"');
    expect(html).toContain("Do koszyka");
    expect(html).toContain(
      "Nie udało się usunąć produktu z ulubionych. Spróbuj ponownie.",
    );
  });
});
