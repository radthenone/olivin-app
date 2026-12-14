import { beforeEach, describe, expect, mock, test } from "bun:test";
import { renderToString } from "react-dom/server";
import type { FavoriteCardItem } from "@olivin/features/favorites";
import type { ProductVariant } from "@olivin/api/generated/apps/schemas";
import { AppIntlProvider } from "@core/i18n";

const actualFavorites = await import("@olivin/features/favorites");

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

mock.module("@olivin/features/favorites", () => ({
  ...actualFavorites,
  useFavorites: () => mockFavoritesState,
  useRemoveFavorite: () => ({
    removeFavorite: async () => {},
    isPending: false,
    removeErrorSlug: null,
    clearError: () => {},
  }),
  useAddFavoriteToCart: () => ({
    addToCart: async () => {},
    isPending: false,
    isError: false,
    reset: () => {},
  }),
}));

mock.module("expo-router", () => ({
  useRouter: () => ({
    push: () => {},
    back: () => {},
  }),
}));

mock.module("@core/auth/auth.provider", () => ({
  useAuthContext: () => ({
    isAuthenticated: true,
    isChecking: false,
  }),
}));

const { FavoritesScreen } = await import("./FavoritesScreen");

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
            available: isAvailable ? 2 : 0,
            price: { amount: 245000, currency: "PLN" },
            images: [],
          } as unknown as ProductVariant)
        : null,
  };
}

describe("FavoritesScreen", () => {
  beforeEach(() => {
    mockFavoritesState = {
      items: [],
      isLoading: false,
      isError: false,
      refetch: async () => {},
    };
  });

  test("renders header and empty state in Polish", () => {
    const html = renderToString(
      <AppIntlProvider initialLocale="pl">
        <FavoritesScreen />
      </AppIntlProvider>,
    );

    expect(html).toContain("Ulubione");
    expect(html).toContain("Zapisane dla Ciebie");
    expect(html).toContain("Nie masz jeszcze ulubionych");
    expect(html).toContain("Kontynuuj zakupy");
  });

  test("renders error state with retry action in English", () => {
    mockFavoritesState.isError = true;

    const html = renderToString(
      <AppIntlProvider initialLocale="en">
        <FavoritesScreen />
      </AppIntlProvider>,
    );

    expect(html).toContain("Could not load favourites.");
    expect(html).toContain("Try again");
  });

  test("renders favorite product cards with remove and add to cart actions", () => {
    mockFavoritesState.items = [
      makeItem("diamond-ring", "Pierścionek z brylantem", 1, true),
    ];

    const html = renderToString(
      <AppIntlProvider initialLocale="pl">
        <FavoritesScreen />
      </AppIntlProvider>,
    );

    expect(html).toContain("Pierścionek z brylantem");
    expect(html).toContain("Usuń z ulubionych");
    expect(html).toContain("Do koszyka");
  });
});
