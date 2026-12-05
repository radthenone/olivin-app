import type { DeliveryCountryStorage } from "@olivin/features/catalog";

/**
 * Bezpieczny fallback adaptera kraju dostawy (#366).
 *
 * Expo wybiera `delivery-country.storage.native.ts` albo `delivery-country.storage.web.ts`.
 * Ten plik działa tam, gdzie wariantu nie ma (np. w `bun test`). Nie importuje SecureStore.
 */
export const deliveryCountryStorage: DeliveryCountryStorage = {
  async read() {
    return null;
  },

  async write() {},
};
