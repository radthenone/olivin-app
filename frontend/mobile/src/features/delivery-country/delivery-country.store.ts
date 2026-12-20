import { create } from "zustand";
import {
  syncDeliveryCountryOnLogin,
  type DeliveryCountry,
  type DeliveryCountryStorage,
} from "@olivin/features/catalog";

import { deliveryCountryStorage } from "./delivery-country.storage";

/** Kraj przed pierwszym odczytem zapisu; Polska daje PLN (ADR 0035). */
export const DEFAULT_DELIVERY_COUNTRY: DeliveryCountry = "PL";

export type DeliveryCountryState = {
  country: DeliveryCountry;
  /** Zmienia kraj i zapisuje go przez adapter. */
  setCountry: (country: DeliveryCountry) => Promise<void>;
  /** Wczytuje zapamiętany kraj z adaptera, gdy istnieje. */
  hydrate: () => Promise<void>;
};

/**
 * Tworzy store kraju dostawy z wstrzykniętym adapterem zapisu.
 *
 * Args:
 *     storage: Adapter odczytu i zapisu kraju (SecureStore w aplikacji, atrapa w testach).
 *
 * Returns:
 *     Hook Zustand z krajem oraz akcjami `setCountry` i `hydrate`.
 */
export function createDeliveryCountryStore(storage: DeliveryCountryStorage) {
  return create<DeliveryCountryState>((set) => ({
    country: DEFAULT_DELIVERY_COUNTRY,
    setCountry: async (country) => {
      set({ country });
      await storage.write(country);
    },
    hydrate: async () => {
      const saved = await storage.read();
      if (saved) {
        set({ country: saved });
      }
    },
  }));
}

/** Store aplikacji z adapterem SecureStore. */
export const useDeliveryCountryStore = createDeliveryCountryStore(
  deliveryCountryStorage,
);

/**
 * Synchronizuje kraj po zalogowaniu: kraj z profilu ma pierwszeństwo przed zapamiętanym.
 *
 * Returns:
 *     Promise bez wartości; stan store zmienia się tylko wtedy, gdy kraj jest znany.
 */
export async function syncDeliveryCountryWithProfile(): Promise<void> {
  const result = await syncDeliveryCountryOnLogin(deliveryCountryStorage);
  if (result.country) {
    useDeliveryCountryStore.setState({ country: result.country });
  }
}
