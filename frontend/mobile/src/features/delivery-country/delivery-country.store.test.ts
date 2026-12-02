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

describe("delivery country store (#366)", () => {
  test("domyślnie Polska i bez zapisu w adapterze", () => {
    const { state, storage } = memoryStorage(null);
    const store = createDeliveryCountryStore(storage);

    expect(store.getState().country).toBe(DEFAULT_DELIVERY_COUNTRY);
    expect(state.writes).toEqual([]);
  });

  test("setCountry zmienia stan i zapisuje kraj przez adapter", async () => {
    const { state, storage } = memoryStorage(null);
    const store = createDeliveryCountryStore(storage);

    await store.getState().setCountry("DE");

    expect(store.getState().country).toBe("DE");
    expect(state.writes).toEqual(["DE"]);
  });

  test("hydrate ładuje zapamiętany kraj", async () => {
    const { storage } = memoryStorage("FR");
    const store = createDeliveryCountryStore(storage);

    await store.getState().hydrate();

    expect(store.getState().country).toBe("FR");
  });

  test("hydrate bez zapamiętanego kraju zostawia domyślny", async () => {
    const { storage } = memoryStorage(null);
    const store = createDeliveryCountryStore(storage);

    await store.getState().hydrate();

    expect(store.getState().country).toBe(DEFAULT_DELIVERY_COUNTRY);
  });
});
