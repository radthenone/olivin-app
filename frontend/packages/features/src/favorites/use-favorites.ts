import { useCallback, useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  getFavoritesListQueryKey,
  useFavoritesDestroy,
  useFavoritesList,
  type favoritesListResponse,
} from "@olivin/api/generated/apps/favorites/favorites";
import { useProductsList } from "@olivin/api/generated/apps/products/products";
import { useCartItemsCreate } from "@olivin/api/generated/apps/cart/cart";
import type {
  FavoritesListCurrency,
  ProductsListCurrency,
} from "@olivin/api/generated/apps/schemas";

import {
  sortProductsBySlugOrder,
  type FavoriteCardItem,
} from "./favorites-helpers";
import {
  GUEST_FAVORITES_CHANGE_EVENT,
  GUEST_FAVORITES_STORAGE_KEY,
  MAX_GUEST_FAVORITES_SLUGS,
  readGuestFavoriteSlugs,
  removeGuestFavoriteSlug,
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

/**
 * Pobiera listę ulubionych kart produktów dla zalogowanego użytkownika
 * (`GET /favorites/`) albo dla gościa z pamięci lokalnej (`GET /products/?slug=...`).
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

  const authQuery = useFavoritesList(listParams, {
    query: {
      enabled: isSessionReady && isAuthenticated,
    },
  });

  const slugParam = guestSlugs.join(",");
  const guestQuery = useProductsList(
    {
      slug: slugParam,
      currency,
      pageSize: Math.max(guestSlugs.length, 1),
    },
    {
      query: {
        enabled:
          isSessionReady &&
          !isAuthenticated &&
          guestSlugs.length > 0 &&
          guestSlugs.length <= MAX_GUEST_FAVORITES_SLUGS,
      },
    },
  );

  const items: FavoriteCardItem[] = useMemo(() => {
    if (isAuthenticated) {
      return (authQuery.data?.data.results ?? []).map((entry) => entry.product);
    }

    if (guestSlugs.length === 0) {
      return [];
    }

    const products = guestQuery.data?.data.results ?? [];
    return sortProductsBySlugOrder(products, guestSlugs);
  }, [
    isAuthenticated,
    authQuery.data?.data.results,
    guestSlugs,
    guestQuery.data?.data.results,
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
  }, [isAuthenticated, authQuery, guestQuery, guestSlugs.length, syncGuestSlugs]);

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
        const previous = queryClient.getQueryData<favoritesListResponse>(queryKey);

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

/**
 * Dodaje najtańszy wariant produktu ulubionego do koszyka (`POST /cart/items/`).
 *
 * Returns:
 *     Funkcja `addToCart(variantId)` oraz mutacja Orvala.
 */
export function useAddFavoriteToCart() {
  const mutation = useCartItemsCreate();

  const addToCart = useCallback(
    async (variantId: string) => {
      return mutation.mutateAsync({
        data: {
          variant: variantId,
          quantity: 1,
        },
      });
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
