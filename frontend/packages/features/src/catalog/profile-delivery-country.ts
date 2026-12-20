import {
  customersProfileList,
  customersProfilePartialUpdate,
} from "@olivin/api/generated/apps/profiles/profiles";

import {
  DELIVERY_COUNTRY_COOKIE_NAME,
  isEuDeliveryCountry,
  type DeliveryCountry,
} from "./delivery-country";

/**
 * Zapisuje kraj dostawy w ciasteczku przeglądarki (ADR 0035).
 *
 * Ważność: 1 rok. Flaga `Secure` jest dodawana wyłącznie przy połączeniu HTTPS.
 *
 * Args:
 *     country: Kraj dostawy wybrany przez klienta (UE).
 */
export function saveDeliveryCountryCookie(country: DeliveryCountry): void {
  if (typeof document === "undefined") {
    return;
  }
  const isHttps =
    typeof location !== "undefined" && location.protocol === "https:";
  const secure = isHttps ? "; Secure" : "";
  document.cookie = `${DELIVERY_COUNTRY_COOKIE_NAME}=${country}; path=/; max-age=31536000; SameSite=Lax${secure}`;
}

/**
 * Odczytuje zapisany w ciasteczku kraj dostawy.
 *
 * Returns:
 *     Prawidłowy kod kraju UE lub `null`, jeśli ciasteczko nie istnieje lub ma błędną wartość.
 */
export function readDeliveryCountryCookie(): DeliveryCountry | null {
  if (typeof document === "undefined") {
    return null;
  }
  const match = document.cookie
    .split("; ")
    .find((row) => row.startsWith(`${DELIVERY_COUNTRY_COOKIE_NAME}=`));

  if (!match) {
    return null;
  }

  const value = match.split("=")[1];
  return isEuDeliveryCountry(value) ? value : null;
}

/**
 * Pobiera profil zalogowanego klienta (pierwszy wynik listy).
 *
 * Returns:
 *     Profil klienta albo `undefined`, gdy odpowiedź nie zawiera wyników.
 */
async function fetchOwnProfile() {
  const listRes = await customersProfileList();
  return listRes.data.results?.[0];
}

/**
 * Zapisuje kraj dostawy w profilu zalogowanego klienta (ADR 0035, #363).
 *
 * Pobiera profil użytkownika i aktualizuje pole `deliveryCountry`.
 *
 * Args:
 *     country: Kod kraju dostawy.
 *
 * Throws:
 *     Error w przypadku braku profilu lub niepowodzenia zapisu API.
 */
export async function saveProfileDeliveryCountry(
  country: DeliveryCountry,
): Promise<void> {
  const profile = await fetchOwnProfile();

  if (!profile?.id) {
    throw new Error("Nie znaleziono profilu klienta.");
  }

  await customersProfilePartialUpdate(profile.id, {
    deliveryCountry: country,
  });
}

/**
 * Lokalny zapis kraju dostawy, z którego korzysta synchronizacja po zalogowaniu (ADR 0035, #366).
 *
 * Web trzyma kraj w ciasteczku, aplikacja mobilna w SecureStore. Oba miejsca
 * implementują ten sam kontrakt.
 */
export type DeliveryCountryStorage = {
  read(): Promise<DeliveryCountry | null>;
  write(country: DeliveryCountry): Promise<void>;
};

/** Adapter ciasteczka dla webu; domyślny w `syncDeliveryCountryOnLogin`. */
export const cookieDeliveryCountryStorage: DeliveryCountryStorage = {
  async read() {
    return readDeliveryCountryCookie();
  },
  async write(country) {
    saveDeliveryCountryCookie(country);
  },
};

export type SyncDeliveryCountryResult = {
  country: DeliveryCountry | null;
  /** `profile` — kraj z profilu, `cookie` — kraj z lokalnego zapisu, `none` — brak kraju. */
  source: "profile" | "cookie" | "none";
};

/**
 * Synchronizuje kraj dostawy po zalogowaniu klienta (ADR 0035, #363, #366).
 *
 * Reguły:
 * - Jeśli profil klienta zawiera zapisany kraj dostawy, nadpisuje lokalny zapis.
 * - Jeśli profil jest pusty, przejmuje lokalny zapis (jeśli istnieje).
 * - Błędy komunikacji z API profilu nie przerywają logowania.
 *
 * Args:
 *     storage: Adapter lokalnego zapisu; domyślnie ciasteczko przeglądarki.
 *
 * Returns:
 *     Obiekt z ustalonym krajem dostawy i źródłem ('profile', 'cookie' lub 'none').
 */
export async function syncDeliveryCountryOnLogin(
  storage: DeliveryCountryStorage = cookieDeliveryCountryStorage,
): Promise<SyncDeliveryCountryResult> {
  const storedCountry = await storage.read().catch(() => null);

  try {
    const profile = await fetchOwnProfile();

    const profileCountry = profile?.deliveryCountry;

    if (profileCountry && isEuDeliveryCountry(profileCountry)) {
      await storage.write(profileCountry).catch(() => undefined);
      return { country: profileCountry, source: "profile" };
    }

    if (storedCountry && profile?.id) {
      try {
        await customersProfilePartialUpdate(profile.id, {
          deliveryCountry: storedCountry,
        });
      } catch {
        // Błąd zapisu profilu nie cofa lokalnego wyboru
      }
      return { country: storedCountry, source: "cookie" };
    }
  } catch {
    // Niepowodzenie pobrania profilu nie powinno blokować zalogowania
  }

  return { country: storedCountry ?? null, source: "none" };
}
