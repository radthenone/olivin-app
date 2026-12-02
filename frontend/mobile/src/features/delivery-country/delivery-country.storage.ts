import * as SecureStore from "expo-secure-store";
import {
  isEuDeliveryCountry,
  type DeliveryCountryStorage,
} from "@olivin/features/catalog";
import { log } from "@core/logger";

/** Klucz SecureStore z zapamiętanym krajem dostawy. */
const DELIVERY_COUNTRY_KEY = "olivin.delivery_country";

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * Adapter lokalnego zapisu kraju dostawy na SecureStore (ADR 0035, #366).
 *
 * Dlaczego SecureStore: to jedyny trwały zapis w aplikacji, a moduł mobile-native
 * zakazuje AsyncStorage. Błąd odczytu albo zapisu nie przerywa działania, a wartość
 * spoza Unii odrzuca się.
 */
export const deliveryCountryStorage: DeliveryCountryStorage = {
  async read() {
    try {
      const value = await SecureStore.getItemAsync(DELIVERY_COUNTRY_KEY);
      return isEuDeliveryCountry(value) ? value : null;
    } catch (error: unknown) {
      log.error("Nie udało się odczytać kraju dostawy.", {
        error: getErrorMessage(error),
      });
      return null;
    }
  },

  async write(country) {
    try {
      await SecureStore.setItemAsync(DELIVERY_COUNTRY_KEY, country);
    } catch (error: unknown) {
      log.error("Nie udało się zapisać kraju dostawy.", {
        error: getErrorMessage(error),
      });
    }
  },
};
