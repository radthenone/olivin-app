import type { DevicePreferencesStorage } from "./device-preferences.types";

/** Rok w sekundach: tyle żyje ciasteczko z ustawieniem. */
const MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

/**
 * Zapis motywu i języka w ciasteczku, bo SecureStore działa tylko natywnie (#498).
 */
export const devicePreferencesStorage: DevicePreferencesStorage = {
  async read(key) {
    const prefix = `olivin.${key}=`;
    const entry = document.cookie
      .split("; ")
      .find((item) => item.startsWith(prefix));
    return entry ? entry.slice(prefix.length) : null;
  },

  async write(key, value) {
    const maxAge = value === null ? 0 : MAX_AGE_SECONDS;
    document.cookie = `olivin.${key}=${value ?? ""}; path=/; max-age=${maxAge}; samesite=lax`;
  },
};
