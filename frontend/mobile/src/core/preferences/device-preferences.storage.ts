import type { DevicePreferencesStorage } from "./device-preferences.types";

/**
 * Bezpieczny fallback zapisu ustawień (#498).
 *
 * Expo wybiera wariant `.native.ts` albo `.web.ts`. Ten plik działa tam, gdzie
 * wariantu nie ma (np. w `bun test`). Nie importuje SecureStore.
 */
export const devicePreferencesStorage: DevicePreferencesStorage = {
  async read() {
    return null;
  },

  async write() {},
};
