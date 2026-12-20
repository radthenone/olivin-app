import { useCallback, useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  favoritesList,
  getFavoritesListQueryKey,
  useFavoritesDestroy,
  type favoritesListResponse,
} from "@olivin/api/generated/apps/favorites/favorites";
import {
  getProductsListQueryKey,
  productsList,
} from "@olivin/api/generated/apps/products/products";
import {
  cartItemsCreate,
  getCartItemsCreateMutationKey,
  type cartItemsCreateResponse,
} from "@olivin/api/generated/apps/cart/cart";
import type {
  Favorite,
  FavoritesListCurrency,
  ProductList,
  ProductsListCurrency,
} from "@olivin/api/generated/apps/schemas";

import {
  chunkSlugs,
  sortProductsBySlugOrder,
  type FavoriteCardItem,
} from "./favorites-helpers";
import {
  GUEST_FAVORITES_CHANGE_EVENT,
  GUEST_FAVORITES_STORAGE_KEY,
  MAX_GUEST_FAVORITES_SLUGS,
  readGuestCartToken,
  readGuestFavoriteSlugs,
  removeGuestFavoriteSlug,
  writeGuestCartToken,
  type GuestFavoritesStorage,
} from "./guest-favorites";

export type FavoritesCurrency = FavoritesListCurrency & ProductsListCurrency;

export interface UseFavoritesParams {
  /** Czy użytkownik jest zalogowany. */
  isAuthenticated: boolean;
  /** Czy stan sesji jest już znany (zapobiega przedwczesnemu zapytaniu gościa). */
  isSessionReady?: boolean;
  /** Waluta katalogu wynikająca z kraju dostawy. */
  currency?: FavoritesCurrency;
  /** Opcjonalny magazyn dla listy gościa (domyślnie `localStorage`). */
  guestStorage?: GuestFavoritesStorage | null;
}

const MAX_FAVORITE_PAGES = 50;

/**
 * Pobiera wszystkie strony `GET /favorites/`, aby lista nie kończyła się na pierwszej stronie.
 *
 * Args:
 *     currency: Opcjonalna waluta katalogu.
 *     signal: Sygnał przerwania żądania.
 *     fetchPage: Funkcja pobierająca stronę (domyślnie `favoritesList` z Orvala).
 *
 * Returns:
 *     Odpowiedź `favoritesListResponse` z połączoną listą `results`.
 */
export async function fetchAllFavorites(
  currency?: FavoritesCurrency,
  signal?: AbortSignal,
  fetchPage: typeof favoritesList = favoritesList,
): Promise<favoritesListResponse> {
  const baseParams = currency ? { currency } : {};
  const firstPage = await fetchPage({ ...baseParams, page: 1 }, { signal });

  if (!firstPage.data.next) {
    return firstPage;
  }

  const allResults: Favorite[] = [...firstPage.data.results];
  let page = 2;
  let hasNext = Boolean(firstPage.data.next);

  while (hasNext && page <= MAX_FAVORITE_PAGES) {
    const nextPage = await fetchPage({ ...baseParams, page }, { signal });
    allResults.push(...nextPage.data.results);
    hasNext = Boolean(nextPage.data.next);
    page += 1;
  }

  return {
    ...firstPage,
    data: {
      ...firstPage.data,
      next: null,
      results: allResults,
    },
  };
}

/**
 * Pobiera produkty gościa w porcjach ≤ 100 slugów (`max_page_size = 100`)
 * i zwraca je w kolejności z pamięci lokalnej.
 *
 * Args:
 *     slugs: Lista slugów zapisanych przez gościa.
 *     currency: Opcjonalna waluta katalogu.
 *     signal: Sygnał przerwania żądania.
 *     fetchProducts: Funkcja pobierająca produkty (domyślnie `productsList` z Orvala).
 *
 * Returns:
 *     Posortowana lista produktów.
 */
export async function fetchGuestFavoriteProducts(
  slugs: readonly string[],
  currency?: FavoritesCurrency,
  signal?: AbortSignal,
  fetchProducts: typeof productsList = productsList,
): Promise<ProductList[]> {
  const chunks = chunkSlugs(slugs);
  if (chunks.length === 0) {
    return [];
  }

  const responses = await Promise.all(
    chunks.map((chunk) =>
      fetchProducts(
        {
          slug: chunk.join(","),
          currency,
          pageSize: chunk.length,
        },
        { signal },
      ),
    ),
  );

  const products = responses.flatMap((response) => response.data.results);
  return sortProductsBySlugOrder(products, slugs);
}

/**
 * Dodaje wariant do koszyka przez `POST /cart/items/` z obsługą `cartToken` gościa.
 *
 * Args:
 *     variantId: Identyfikator wybranego wariantu.
 *     options: Stan logowania, magazyn tokena gościa i opcjonalny transport.
 *
 * Returns:
 *     Odpowiedź utworzenia pozycji koszyka.
 */
export async function addFavoriteToCartItem(
  variantId: string,
  {
    isAuthenticated = false,
    guestStorage,
    createCartItem = cartItemsCreate,
  }: UseAddFavoriteToCartParams & {
    createCartItem?: typeof cartItemsCreate;
  } = {},
): Promise<cartItemsCreateResponse> {
  const token = isAuthenticated ? null : readGuestCartToken(guestStorage);
  const requestOptions = token
    ? { headers: { "X-Cart-Token": token } }
    : undefined;

  const response = await createCartItem(
    { variant: variantId, quantity: 1 },
    requestOptions,
  );

  if (!isAuthenticated && response.data.cartToken) {
    writeGuestCartToken(response.data.cartToken, guestStorage);
  }

  return response;
}

/**
 * Pobiera listę ulubionych kart produktów dla zalogowanego użytkownika
 * (`GET /favorites/` ze wszystkich stron) albo dla gościa z pamięci lokalnej
 * (`GET /products/?slug=...` w porcjach ≤ 100).
 *
 * Args:
 *     params: Stan uwierzytelnienia, waluta oraz opcjonalny magazyn gościa.
 *
 * Returns:
 *     Lista kart, stan ładowania, błędu oraz funkcja ponowienia.
 */
export function useFavorites({
  isAuthenticated,
  isSessionReady = true,
  currency,
  guestStorage,
}: UseFavoritesParams) {
  const [guestSlugs, setGuestSlugs] = useState<string[]>(() =>
    isAuthenticated ? [] : readGuestFavoriteSlugs(guestStorage),
  );

  const syncGuestSlugs = useCallback(() => {
    setGuestSlugs(readGuestFavoriteSlugs(guestStorage));
  }, [guestStorage]);

  useEffect(() => {
    if (isAuthenticated || !isSessionReady) {
      return;
    }

    syncGuestSlugs();

    if (typeof window === "undefined") {
      return;
    }

    const onStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === GUEST_FAVORITES_STORAGE_KEY) {
        syncGuestSlugs();
      }
    };
    const onLocalChange = () => {
      syncGuestSlugs();
    };

    window.addEventListener("storage", onStorage);
    window.addEventListener(GUEST_FAVORITES_CHANGE_EVENT, onLocalChange);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(GUEST_FAVORITES_CHANGE_EVENT, onLocalChange);
    };
  }, [isAuthenticated, isSessionReady, syncGuestSlugs]);

  const listParams = currency ? { currency } : undefined;

  const authQuery = useQuery({
    queryKey: getFavoritesListQueryKey(listParams),
    queryFn: ({ signal }) => fetchAllFavorites(currency, signal),
    enabled: isSessionReady && isAuthenticated,
  });

  const slugParam = guestSlugs.join(",");
  const guestQuery = useQuery({
    queryKey: getProductsListQueryKey({
      slug: slugParam,
      currency,
      pageSize: guestSlugs.length,
    }),
    queryFn: ({ signal }) =>
      fetchGuestFavoriteProducts(guestSlugs, currency, signal),
    enabled:
      isSessionReady &&
      !isAuthenticated &&
      guestSlugs.length > 0 &&
      guestSlugs.length <= MAX_GUEST_FAVORITES_SLUGS,
  });

  const items: FavoriteCardItem[] = useMemo(() => {
    if (isAuthenticated) {
      return (authQuery.data?.data.results ?? []).map((entry) => entry.product);
    }

    if (guestSlugs.length === 0) {
      return [];
    }

    return guestQuery.data ?? [];
  }, [
    isAuthenticated,
    authQuery.data?.data.results,
    guestSlugs,
    guestQuery.data,
  ]);

  const isLoading =
    !isSessionReady ||
    (isAuthenticated
      ? authQuery.isLoading
      : guestSlugs.length > 0 && guestQuery.isLoading);

  const isError = isAuthenticated
    ? authQuery.isError
    : guestSlugs.length > 0 && guestQuery.isError;

  const refetch = useCallback(() => {
    if (isAuthenticated) {
      return authQuery.refetch();
    }
    syncGuestSlugs();
    if (guestSlugs.length > 0) {
      return guestQuery.refetch();
    }
    return Promise.resolve();
  }, [
    isAuthenticated,
    authQuery,
    guestQuery,
    guestSlugs.length,
    syncGuestSlugs,
  ]);

  return {
    items,
    isLoading,
    isError,
    refetch,
  };
}

/**
 * Usuwa produkt z ulubionych z natychmiastowym zniknięciem karty z listy.
 *
 * Dla zalogowanego użytkownika wysyła `DELETE /favorites/{slug}/` i w razie
 * błędu przywraca poprzednią listę w cache React Query. Dla gościa usuwa
 * slug wyłącznie z pamięci lokalnej.
 *
 * Args:
 *     params: Stan uwierzytelnienia, waluta oraz opcjonalny magazyn gościa.
 *
 * Returns:
 *     Funkcja `removeFavorite(slug)` oraz stan błędu ostatniej próby.
 */
export function useRemoveFavorite({
  isAuthenticated,
  currency,
  guestStorage,
}: Omit<UseFavoritesParams, "isSessionReady">) {
  const queryClient = useQueryClient();
  const [removeErrorSlug, setRemoveErrorSlug] = useState<string | null>(null);
  const queryKey = getFavoritesListQueryKey(
    currency ? { currency } : undefined,
  );

  const destroyMutation = useFavoritesDestroy({
    mutation: {
      onMutate: async ({ slug }) => {
        setRemoveErrorSlug(null);
        await queryClient.cancelQueries({ queryKey });
        const previous =
          queryClient.getQueryData<favoritesListResponse>(queryKey);

        if (previous) {
          queryClient.setQueryData<favoritesListResponse>(queryKey, {
            ...previous,
            data: {
              ...previous.data,
              results: previous.data.results.filter(
                (entry) => entry.product.slug !== slug,
              ),
              count: Math.max(0, previous.data.count - 1),
            },
          });
        }

        return { previous };
      },
      onError: (_error, variables, context) => {
        if (context?.previous) {
          queryClient.setQueryData(queryKey, context.previous);
        }
        setRemoveErrorSlug(variables.slug);
      },
      onSettled: () => {
        void queryClient.invalidateQueries({ queryKey });
      },
    },
  });

  const removeFavorite = useCallback(
    async (slug: string) => {
      setRemoveErrorSlug(null);
      if (!isAuthenticated) {
        removeGuestFavoriteSlug(slug, guestStorage);
        return;
      }
      await destroyMutation.mutateAsync({ slug });
    },
    [destroyMutation, guestStorage, isAuthenticated],
  );

  const clearError = useCallback(() => {
    setRemoveErrorSlug(null);
  }, []);

  return {
    removeFavorite,
    isPending: destroyMutation.isPending,
    removeErrorSlug,
    clearError,
  };
}

export interface UseAddFavoriteToCartParams {
  /** Czy użytkownik jest zalogowany (gość używa nagłówka `X-Cart-Token`). */
  isAuthenticated?: boolean;
  /** Opcjonalny magazyn dla tokena koszyka gościa (domyślnie `localStorage`). */
  guestStorage?: GuestFavoritesStorage | null;
}

/**
 * Dodaje najtańszy wariant produktu ulubionego do koszyka (`POST /cart/items/`).
 *
 * Dla gościa przekazuje zapisany token koszyka w nagłówku `X-Cart-Token`
 * oraz zapisuje `cartToken` zwrócony w odpowiedzi, żeby kolejne dodania
 * trafiały do tego samego koszyka.
 *
 * Args:
 *     params: Stan uwierzytelnienia oraz opcjonalny magazyn tokena koszyka.
 *
 * Returns:
 *     Funkcja `addToCart(variantId)` oraz stan mutacji.
 */
export function useAddFavoriteToCart({
  isAuthenticated = false,
  guestStorage,
}: UseAddFavoriteToCartParams = {}) {
  const mutation = useMutation<cartItemsCreateResponse, unknown, string>({
    mutationKey: getCartItemsCreateMutationKey(),
    mutationFn: (variantId: string) =>
      addFavoriteToCartItem(variantId, { isAuthenticated, guestStorage }),
  });

  const addToCart = useCallback(
    async (variantId: string) => {
      return mutation.mutateAsync(variantId);
    },
    [mutation],
  );

  return {
    addToCart,
    isPending: mutation.isPending,
    isError: mutation.isError,
    reset: mutation.reset,
  };
}
