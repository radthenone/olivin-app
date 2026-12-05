import {
  currencyFromDeliveryCountry,
  type CatalogCurrency,
} from "@olivin/features/catalog";

import { useDeliveryCountryStore } from "./delivery-country.store";

/**
 * Kraj dostawy i waluta katalogu dla komponentów React.
 *
 * Returns:
 *     Kraj, waluta wynikająca z kraju (PLN albo EUR) i akcja zmiany kraju.
 */
export function useDeliveryCountry() {
  const country = useDeliveryCountryStore((state) => state.country);
  const setCountry = useDeliveryCountryStore((state) => state.setCountry);
  const currency: CatalogCurrency = currencyFromDeliveryCountry(country);

  return { country, currency, setCountry };
}
