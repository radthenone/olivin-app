export {
  GUEST_FAVORITES_CHANGE_EVENT,
  GUEST_FAVORITES_STORAGE_KEY,
  MAX_GUEST_FAVORITES_SLUGS,
  createMemoryGuestFavoritesStorage,
  normalizeGuestFavoriteSlugs,
  readGuestFavoriteSlugs,
  removeGuestFavoriteSlug,
  writeGuestFavoriteSlugs,
} from "./guest-favorites";
export type { GuestFavoritesStorage } from "./guest-favorites";

export {
  getPrimaryVariantImage,
  resolveFavoriteCartAction,
  sortProductsBySlugOrder,
} from "./favorites-helpers";
export type {
  FavoriteCardItem,
  FavoriteCartAction,
} from "./favorites-helpers";

export {
  useAddFavoriteToCart,
  useFavorites,
  useRemoveFavorite,
} from "./use-favorites";
export type { FavoritesCurrency, UseFavoritesParams } from "./use-favorites";
