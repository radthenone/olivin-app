/** Klucz w `localStorage` dla listy ulubionych gościa (#356, #551). */
export const GUEST_FAVORITES_STORAGE_KEY = "olivin_guest_favorites";

/** Klucz w `localStorage` dla tokena koszyka gościa (#551). */
export const GUEST_CART_TOKEN_STORAGE_KEY = "olivin_cart_token";

/** Maksymalna liczba slugów obsługiwana przez filtr `?slug=` API produktów (#565). */
export const MAX_GUEST_FAVORITES_SLUGS = 500;

/** Zdarzenie przeglądarki informujące o zmianie listy ulubionych gościa w tej samej karcie. */
export const GUEST_FAVORITES_CHANGE_EVENT = "olivin:guest-favorites-change";

/** Minimalny kontrakt magazynu klucz–wartość (kompatybilny z `localStorage`). */
export interface GuestFavoritesStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/**
 * Tworzy prosty magazyn w pamięci na potrzeby testów i środowisk bez DOM.
 *
 * Args:
 *     initialRaw: Opcjonalna początkowa wartość JSON pod kluczem ulubionych.
 *
 * Returns:
 *     Obiekt zgodny z `GuestFavoritesStorage`.
 */
export function createMemoryGuestFavoritesStorage(
  initialRaw?: string,
): GuestFavoritesStorage {
  const store = new Map<string, string>();
  if (initialRaw !== undefined) {
    store.set(GUEST_FAVORITES_STORAGE_KEY, initialRaw);
  }
  return {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => {
      store.set(key, value);
    },
  };
}

function getDefaultStorage(): GuestFavoritesStorage | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/**
 * Normalizuje listę slugów gościa: usuwa puste wpisy i duplikaty,
 * zachowuje kolejność i przycina do `MAX_GUEST_FAVORITES_SLUGS`.
 *
 * Args:
 *     slugs: Surowa lista slugów.
 *
 * Returns:
 *     Znormalizowana tablica unikalnych slugów.
 */
export function normalizeGuestFavoriteSlugs(
  slugs: readonly unknown[],
): string[] {
  const result: string[] = [];
  const seen = new Set<string>();

  for (const raw of slugs) {
    if (typeof raw !== "string") {
      continue;
    }
    const trimmed = raw.trim();
    if (!trimmed || seen.has(trimmed)) {
      continue;
    }
    seen.add(trimmed);
    result.push(trimmed);
    if (result.length >= MAX_GUEST_FAVORITES_SLUGS) {
      break;
    }
  }

  return result;
}

/**
 * Odczytuje zapisane slugi ulubionych gościa z magazynu lokalnego.
 *
 * Args:
 *     storage: Opcjonalny magazyn (domyślnie `window.localStorage`).
 *
 * Returns:
 *     Lista slugów w kolejności zapisu.
 */
export function readGuestFavoriteSlugs(
  storage: GuestFavoritesStorage | null = getDefaultStorage(),
): string[] {
  if (!storage) {
    return [];
  }

  try {
    const raw = storage.getItem(GUEST_FAVORITES_STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return normalizeGuestFavoriteSlugs(parsed);
  } catch {
    return [];
  }
}

/**
 * Zapisuje listę slugów ulubionych gościa i powiadamia subskrybentów w karcie.
 *
 * Args:
 *     slugs: Lista slugów do zapisania.
 *     storage: Opcjonalny magazyn (domyślnie `window.localStorage`).
 *
 * Returns:
 *     Znormalizowana lista zapisanych slugów.
 */
export function writeGuestFavoriteSlugs(
  slugs: readonly string[],
  storage: GuestFavoritesStorage | null = getDefaultStorage(),
): string[] {
  const normalized = normalizeGuestFavoriteSlugs(slugs);
  if (!storage) {
    return normalized;
  }

  try {
    storage.setItem(GUEST_FAVORITES_STORAGE_KEY, JSON.stringify(normalized));
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent(GUEST_FAVORITES_CHANGE_EVENT));
    }
  } catch {
    // Brak możliwości zapisu (np. tryb prywatny) nie powinien przerywać UI.
  }

  return normalized;
}

/**
 * Usuwa wskazany slug z listy ulubionych gościa.
 *
 * Args:
 *     slug: Slug produktu do usunięcia.
 *     storage: Opcjonalny magazyn (domyślnie `window.localStorage`).
 *
 * Returns:
 *     Zaktualizowana lista slugów.
 */
export function removeGuestFavoriteSlug(
  slug: string,
  storage: GuestFavoritesStorage | null = getDefaultStorage(),
): string[] {
  const current = readGuestFavoriteSlugs(storage);
  const next = current.filter((item) => item !== slug);
  return writeGuestFavoriteSlugs(next, storage);
}

/**
 * Odczytuje zapisany token koszyka gościa (`X-Cart-Token`).
 *
 * Args:
 *     storage: Opcjonalny magazyn (domyślnie `window.localStorage`).
 *
 * Returns:
 *     Token koszyka albo `null`, gdy go brak.
 */
export function readGuestCartToken(
  storage: GuestFavoritesStorage | null = getDefaultStorage(),
): string | null {
  if (!storage) {
    return null;
  }

  try {
    const token = storage.getItem(GUEST_CART_TOKEN_STORAGE_KEY);
    return token && token.trim().length > 0 ? token.trim() : null;
  } catch {
    return null;
  }
}

/**
 * Zapisuje token koszyka gościa zwrócony przez `POST /cart/items/`.
 *
 * Args:
 *     token: Token koszyka z odpowiedzi API.
 *     storage: Opcjonalny magazyn (domyślnie `window.localStorage`).
 */
export function writeGuestCartToken(
  token: string,
  storage: GuestFavoritesStorage | null = getDefaultStorage(),
): void {
  if (!storage) {
    return;
  }

  const trimmed = token.trim();
  if (!trimmed) {
    return;
  }

  try {
    storage.setItem(GUEST_CART_TOKEN_STORAGE_KEY, trimmed);
  } catch {
    // Brak możliwości zapisu nie powinien przerywać dodania do koszyka.
  }
}
