import { cookieDeliveryCountryStorage } from "@olivin/features/catalog";

/**
 * Adapter kraju dostawy dla webu: ciasteczko, bo SecureStore działa tylko natywnie (#366).
 */
export const deliveryCountryStorage = cookieDeliveryCountryStorage;
