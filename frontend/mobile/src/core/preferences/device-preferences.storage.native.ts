import * as SecureStore from "expo-secure-store";
import { log } from "@core/logger";
import type {
  DevicePreferenceKey,
  DevicePreferencesStorage,
} from "./device-preferences.types";

/** Klucze SecureStore z zapamiętanymi ustawieniami. */
const STORAGE_KEYS: Record<DevicePreferenceKey, string> = {
  theme: "olivin.theme",
  locale: "olivin.locale",
};

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * Zapis motywu i języka w SecureStore (#498).
 *
 * Dlaczego SecureStore: to jedyny trwały zapis w aplikacji, a moduł mobile-native
 * zakazuje AsyncStorage. Błąd odczytu albo zapisu nie przerywa działania.
 */
export const devicePreferencesStorage: DevicePreferencesStorage = {
  async read(key) {
    try {
      return await SecureStore.getItemAsync(STORAGE_KEYS[key]);
    } catch (error: unknown) {
      log.error("Nie udało się odczytać ustawienia urządzenia.", {
        key,
        error: getErrorMessage(error),
      });
      return null;
    }
  },

  async write(key, value) {
    try {
      if (value === null) {
        await SecureStore.deleteItemAsync(STORAGE_KEYS[key]);
      } else {
        await SecureStore.setItemAsync(STORAGE_KEYS[key], value);
      }
    } catch (error: unknown) {
      log.error("Nie udało się zapisać ustawienia urządzenia.", {
        key,
        error: getErrorMessage(error),
      });
    }
  },
};
