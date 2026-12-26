import { beforeEach, describe, expect, mock, test } from "bun:test";
import { renderToString } from "react-dom/server";
import { AppIntlProvider } from "@core/i18n";

// NativeWind i ikony nie ładują się w bun test (jak w OrdersScreen.test.tsx).
mock.module("nativewind", () => ({
  useColorScheme: () => ({ colorScheme: "dark" }),
  colorScheme: { set: () => {}, get: () => "dark" },
  vars: () => ({}),
}));
mock.module("@expo/vector-icons/Ionicons", () => ({ default: () => null }));
mock.module("expo-router", () => ({
  // Komplet nazw: mock jest wspólny dla plików testów, a import nazwy musi istnieć.
  Link: () => null,
  useLocalSearchParams: () => ({}),
  useRouter: () => ({ push: () => {}, replace: () => {}, back: () => {} }),
}));

/** Sesja ustawiana przez testy. */
let mockSession: object = {};
mock.module("@core/auth/auth.provider", () => ({
  useAuthContext: () => ({
    isChecking: false,
    logout: { isPending: false, mutate: () => {} },
    ...mockSession,
  }),
}));

const { AccountSheet } = await import("./AccountSheet");

function render() {
  return renderToString(
    <AppIntlProvider initialLocale="pl">
      <AccountSheet />
    </AppIntlProvider>,
  );
}

describe("AccountSheet", () => {
  beforeEach(() => {
    mockSession = { isAuthenticated: false, user: null };
  });

  test("offers signing in and registration to a guest, without account links", () => {
    const html = render();
    expect(html).toContain("Witaj w Olivin");
    expect(html).toContain("Zaloguj się");
    expect(html).toContain("Załóż konto");
    for (const hidden of ["Profil", "Koszyk", "Zamówienia", "Wyloguj"]) {
      expect(html).not.toContain(`>${hidden}<`);
    }
  });

  test("shows who is signed in with links and logout", () => {
    mockSession = { isAuthenticated: true, user: { display: "Anna" } };
    const html = render();
    expect(html).toContain("Zalogowano jako Anna");
    for (const label of [
      "Profil",
      "Ustawienia",
      "Koszyk",
      "Ulubione",
      "Zamówienia",
      "Wyloguj",
    ]) {
      expect(html).toContain(`>${label}<`);
    }
    expect(html).not.toContain("Witaj w Olivin");
  });

  test("marks the active theme and language for screen readers", () => {
    const html = render();
    const active = [
      ...html.matchAll(/<[^>]*aria-checked="true"[^>]*><div[^>]*>([^<]+)</g),
    ].map((match) => match[1]);
    // Domyślnie: ciemny motyw i język urządzenia.
    expect(active).toEqual(["Ciemny", "Jak w urządzeniu"]);
    expect(html.match(/aria-checked="false"/g)).toHaveLength(3);
  });
});
