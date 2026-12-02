import { describe, expect, test } from "bun:test";
import type {
  DeliveryCountry,
  DeliveryCountryStorage,
} from "@olivin/features/catalog";

import {
  DEFAULT_DELIVERY_COUNTRY,
  createDeliveryCountryStore,
} from "./delivery-country.store";

/** Atrapa adaptera zapisu: pamięta wartość i liczy zapisy. */
function memoryStorage(initial: DeliveryCountry | null) {
  const state: { value: DeliveryCountry | null; writes: DeliveryCountry[] } = {
    value: initial,
    writes: [],
  };
  const storage: DeliveryCountryStorage = {
    read: async () => state.value,
    write: async (country) => {
      state.value = country;
      state.writes.push(country);
    },
  };
  return { state, storage };
}

describe("delivery country store", () => {
  /** Domyślnie Polska i bez zapisu w adapterze. */
  test("defaults to PL without writing to storage", () => {
    const { state, storage } = memoryStorage(null);
    const store = createDeliveryCountryStore(storage);

    expect(store.getState().country).toBe(DEFAULT_DELIVERY_COUNTRY);
    expect(state.writes).toEqual([]);
  });

  /** setCountry zmienia stan i zapisuje kraj przez adapter. */
  test("setCountry updates state and writes through the adapter", async () => {
    const { state, storage } = memoryStorage(null);
    const store = createDeliveryCountryStore(storage);

    await store.getState().setCountry("DE");

    expect(store.getState().country).toBe("DE");
    expect(state.writes).toEqual(["DE"]);
  });

  /** hydrate wczytuje zapamiętany kraj. */
  test("hydrate loads the stored country", async () => {
    const { storage } = memoryStorage("FR");
    const store = createDeliveryCountryStore(storage);

    await store.getState().hydrate();

    expect(store.getState().country).toBe("FR");
  });

  /** hydrate bez zapamiętanego kraju zostawia domyślny kraj. */
  test("hydrate keeps the default when nothing is stored", async () => {
    const { storage } = memoryStorage(null);
    const store = createDeliveryCountryStore(storage);

    await store.getState().hydrate();

    expect(store.getState().country).toBe(DEFAULT_DELIVERY_COUNTRY);
  });
});
