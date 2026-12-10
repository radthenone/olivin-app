import { beforeEach, describe, expect, mock, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";

import messages from "@olivin/i18n/messages/pl.json";

const actualNavigation = await import("next/navigation");
const actualAuth = await import("@olivin/features/auth");
const actualCatalog = await import("@olivin/features/catalog");

let mockIsAuthenticated = false;

mock.module("next/navigation", () => ({
  ...actualNavigation,
  useRouter: () => ({ refresh: () => {} }),
}));

mock.module("@olivin/features/auth", () => ({
  ...actualAuth,
  useSession: () => ({ isAuthenticated: mockIsAuthenticated }),
}));

mock.module("@olivin/features/catalog", () => ({
  ...actualCatalog,
  saveDeliveryCountryCookie: () => {},
  saveProfileDeliveryCountry: async () => {},
}));

const { DeliveryCountrySwitch } = await import("./delivery-country-switch");

describe("DeliveryCountrySwitch", () => {
  beforeEach(() => {
    mockIsAuthenticated = false;
  });

  test("renders ship to label and select with EU countries", () => {
    const html = renderToStaticMarkup(
      <NextIntlClientProvider
        locale="pl"
        messages={messages}
        onError={() => {}}
      >
        <DeliveryCountrySwitch initialCountry="PL" />
      </NextIntlClientProvider>,
    );

    expect(html).toContain("Wysyłka do");
    expect(html).toContain("<select");
    expect(html).toContain("Polska");
    expect(html).toContain("Niemcy");
    expect(html).toContain("Francja");
    // Ensure non-EU countries are not in the select
    expect(html).not.toContain("Stany Zjednoczone");
    expect(html).not.toContain("Wielka Brytania");
  });

  test("gives each instance its own select id bound to its label", () => {
    // Panel boczny i menu mobilne renderują przełącznik jednocześnie.
    const html = renderToStaticMarkup(
      <NextIntlClientProvider
        locale="pl"
        messages={messages}
        onError={() => {}}
      >
        <DeliveryCountrySwitch initialCountry="PL" />
        <DeliveryCountrySwitch initialCountry="PL" />
      </NextIntlClientProvider>,
    );

    const selectIds = [...html.matchAll(/<select[^>]* id="([^"]+)"/g)].map(
      (match) => match[1],
    );
    const labelTargets = [...html.matchAll(/<label[^>]* for="([^"]+)"/g)].map(
      (match) => match[1],
    );

    expect(selectIds).toHaveLength(2);
    expect(selectIds[0]).not.toBe(selectIds[1]);
    expect(labelTargets).toEqual(selectIds);
  });

  test("renders with selected country", () => {
    const html = renderToStaticMarkup(
      <NextIntlClientProvider
        locale="pl"
        messages={messages}
        onError={() => {}}
      >
        <DeliveryCountrySwitch initialCountry="DE" />
      </NextIntlClientProvider>,
    );

    expect(html).toContain("<select");
    expect(html).toContain('value="DE"');
  });
});
