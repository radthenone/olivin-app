import { afterEach, describe, expect, mock, test } from "bun:test";

// NativeWind nie ładuje się w bun test; motyw sprawdza wstrzyknięte `applyTheme`.
mock.module("nativewind", () => ({
  useColorScheme: () => ({ colorScheme: "dark" }),
  colorScheme: { set: () => {}, get: () => "dark" },
  vars: (values: Record<string, string>) => values,
}));

const { getActiveLocale, setActiveLocale } = await import("@core/i18n/locale");
const { createDevicePreferencesStore } =
  await import("./device-preferences.store");

type Key = "theme" | "locale";

/** Atrapa zapisu na urządzeniu; `saved` pokazuje, co przetrwa restart. */
function setup(
  initial: Partial<Record<Key, string>> = {},
  device: "pl" | "en" = "pl",
) {
  const saved: Partial<Record<Key, string>> = { ...initial };
  const appliedThemes: string[] = [];
  const store = createDevicePreferencesStore({
    storage: {
      read: async (key) => saved[key] ?? null,
      write: async (key, value) => {
        if (value === null) delete saved[key];
        else saved[key] = value;
      },
    },
    applyTheme: (theme) => {
      appliedThemes.push(theme);
    },
    getDeviceLocale: () => device,
  });
  return { appliedThemes, saved, store };
}

afterEach(() => setActiveLocale("pl"));

describe("device preferences store", () => {
  /** Bez zapisu: motyw ciemny i język urządzenia. */
  test("starts dark and in the device language without a saved choice", async () => {
    const { appliedThemes, saved, store } = setup({}, "en");
    await store.getState().hydrate();

    expect(store.getState().theme).toBe("dark");
    expect(store.getState().localeChoice).toBeNull();
    expect(appliedThemes).toEqual(["dark"]);
    expect(getActiveLocale()).toBe("en");
    expect(saved).toEqual({});
  });

  /** Zapisany wybór wygrywa z domyślnym. */
  test("restores the saved theme and language", async () => {
    const { appliedThemes, store } = setup(
      { theme: "light", locale: "pl" },
      "en",
    );
    await store.getState().hydrate();

    expect(store.getState().theme).toBe("light");
    expect(store.getState().localeChoice).toBe("pl");
    expect(appliedThemes).toEqual(["light"]);
    expect(getActiveLocale()).toBe("pl");
  });

  /** Uszkodzony zapis nie może zepsuć startu. */
  test("ignores unknown saved values", async () => {
    const { store } = setup({ theme: "sepia", locale: "de" });
    await store.getState().hydrate();

    expect(store.getState().theme).toBe("dark");
    expect(store.getState().localeChoice).toBeNull();
  });

  test("applies and saves a chosen theme", async () => {
    const { appliedThemes, saved, store } = setup();
    await store.getState().setTheme("light");

    expect(appliedThemes).toEqual(["light"]);
    expect(store.getState().theme).toBe("light");
    expect(saved.theme).toBe("light");
  });

  /** „Jak w urządzeniu” zdejmuje wybór i wraca do języka urządzenia. */
  test("applies a chosen language and clears it back to the device one", async () => {
    const { saved, store } = setup();
    await store.getState().setLocaleChoice("en");
    expect(getActiveLocale()).toBe("en");
    expect(saved.locale).toBe("en");

    await store.getState().setLocaleChoice(null);
    expect(getActiveLocale()).toBe("pl");
    expect(saved.locale).toBeUndefined();
  });
});
