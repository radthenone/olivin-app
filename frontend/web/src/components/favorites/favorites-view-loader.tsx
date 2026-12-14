import { getRequestCurrency } from "@/lib/catalog-api";

import { FavoritesView } from "./favorites-view";

/**
 * Dynamiczny wrapper serwerowy czytający walutę kraju dostawy z cookie.
 *
 * Dzięki temu `router.refresh()` po zmianie kraju w `DeliveryCountrySwitch`
 * natychmiast przekazuje aktualną walutę do `FavoritesView`.
 */
export async function FavoritesViewLoader() {
  const currency = await getRequestCurrency();

  return <FavoritesView currency={currency} />;
}
