export {
  GUEST_CART_TOKEN_STORAGE_KEY,
  GUEST_FAVORITES_CHANGE_EVENT,
  GUEST_FAVORITES_STORAGE_KEY,
  MAX_GUEST_FAVORITES_SLUGS,
  createMemoryGuestFavoritesStorage,
  normalizeGuestFavoriteSlugs,
  readGuestCartToken,
  readGuestFavoriteSlugs,
  removeGuestFavoriteSlug,
  writeGuestCartToken,
  writeGuestFavoriteSlugs,
} from "./guest-favorites";
export type { GuestFavoritesStorage } from "./guest-favorites";

export {
  MAX_PRODUCTS_PAGE_SIZE,
  chunkSlugs,
  getPrimaryVariantImage,
  resolveFavoriteCartAction,
  sortProductsBySlugOrder,
} from "./favorites-helpers";
export type { FavoriteCardItem, FavoriteCartAction } from "./favorites-helpers";

export {
  addFavoriteToCartItem,
  fetchAllFavorites,
  fetchGuestFavoriteProducts,
  useAddFavoriteToCart,
  useFavorites,
  useRemoveFavorite,
} from "./use-favorites";
export type {
  FavoritesCurrency,
  UseAddFavoriteToCartParams,
  UseFavoritesParams,
} from "./use-favorites";
