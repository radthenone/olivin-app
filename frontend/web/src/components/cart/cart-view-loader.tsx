import { getRequestCurrency } from "@/lib/catalog-api";

import { CartView } from "./cart-view";

/**
 * Dynamiczny wrapper serwerowy czytający walutę kraju dostawy z cookie.
 *
 * Dzięki temu `router.refresh()` po zmianie kraju przekazuje aktualną walutę
 * do `CartView`, a ceny w koszyku przeliczają się razem z resztą sklepu.
 */
export async function CartViewLoader() {
  const currency = await getRequestCurrency();

  return <CartView currency={currency} />;
}
