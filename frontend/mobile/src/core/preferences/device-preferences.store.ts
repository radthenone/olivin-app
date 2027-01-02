import { isLocale, type Locale } from "@olivin/i18n";
import { create } from "zustand";
import { getDeviceLocale } from "@core/i18n/device-locale";
import { setActiveLocale } from "@core/i18n/locale";
import {
  DEFAULT_MOBILE_THEME,
  setMobileTheme,
  type MobileTheme,
} from "@core/theme/color-scheme";
import { devicePreferencesStorage } from "./device-preferences.storage";
import type { DevicePreferencesStorage } from "./device-preferences.types";

export interface DevicePreferencesState {
  theme: MobileTheme;
  /** Wybrany język; `null` oznacza „Jak w urządzeniu”. */
  localeChoice: Locale | null;
  /** Zmienia motyw od razu i zapamiętuje go na urządzeniu. */
  setTheme: (theme: MobileTheme) => Promise<void>;
  /** Zmienia język od razu; `null` zdejmuje wybór. */
  setLocaleChoice: (locale: Locale | null) => Promise<void>;
  /** Przywraca zapisane ustawienia przed pierwszym ekranem. */
  hydrate: () => Promise<void>;
}

interface DevicePreferencesDeps {
  storage: DevicePreferencesStorage;
  applyTheme: (theme: MobileTheme) => void;
  getDeviceLocale: () => Locale;
}

/**
 * Tworzy store motywu i języka z wstrzykniętym zapisem.
 *
 * Args:
 *     deps: Zapis na urządzeniu, funkcja ustawiająca motyw i odczyt języka urządzenia.
 *
 * Returns:
 *     Hook Zustand z ustawieniami i akcjami `setTheme`, `setLocaleChoice`, `hydrate`.
 */
export function createDevicePreferencesStore(deps: DevicePreferencesDeps) {
  const { storage, applyTheme } = deps;

  return create<DevicePreferencesState>((set) => ({
    theme: DEFAULT_MOBILE_THEME,
    localeChoice: null,
    setTheme: async (theme) => {
      applyTheme(theme);
      set({ theme });
      await storage.write("theme", theme);
    },
    setLocaleChoice: async (localeChoice) => {
      setActiveLocale(localeChoice ?? deps.getDeviceLocale());
      set({ localeChoice });
      await storage.write("locale", localeChoice);
    },
    hydrate: async () => {
      const [savedTheme, savedLocale] = await Promise.all([
        storage.read("theme"),
        storage.read("locale"),
      ]);
      const theme =
        savedTheme === "light" || savedTheme === "dark"
          ? savedTheme
          : DEFAULT_MOBILE_THEME;
      const localeChoice = isLocale(savedLocale) ? savedLocale : null;
      applyTheme(theme);
      setActiveLocale(localeChoice ?? deps.getDeviceLocale());
      set({ theme, localeChoice });
    },
  }));
}

/** Store aplikacji: SecureStore na urządzeniu, ciasteczko na webie. */
export const useDevicePreferencesStore = createDevicePreferencesStore({
  storage: devicePreferencesStorage,
  applyTheme: setMobileTheme,
  getDeviceLocale,
});
