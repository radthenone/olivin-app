import type { OrderStatusEnum } from "@olivin/api/generated/apps/schemas";
import { orderStatusRole, type OrderStatusRole } from "@olivin/features/orders";

/** Klasy plakietki statusu zamówienia (tło, kropka, tekst). */
export interface OrderStatusClasses {
  container: string;
  dot: string;
  text: string;
}

/** Pełne nazwy klas, żeby NativeWind wygenerował je statycznie z `@olivin/tokens`. */
const ROLE_CLASSES: Record<OrderStatusRole, OrderStatusClasses> = {
  "status-info": {
    container: "bg-status-info-bg",
    dot: "bg-status-info-fg",
    text: "text-status-info-fg",
  },
  "status-ship": {
    container: "bg-status-ship-bg",
    dot: "bg-status-ship-fg",
    text: "text-status-ship-fg",
  },
  "status-ok": {
    container: "bg-status-ok-bg",
    dot: "bg-status-ok-fg",
    text: "text-status-ok-fg",
  },
  muted: {
    container: "bg-muted",
    dot: "bg-muted-foreground",
    text: "text-muted-foreground",
  },
};

/**
 * Klasy NativeWind plakietki dla statusu zamówienia.
 *
 * Args:
 *     status: Etap cyklu życia zamówienia z API.
 *
 * Returns:
 *     Klasy tła, kropki i tekstu dla roli koloru statusu.
 */
export function orderStatusClasses(
  status: OrderStatusEnum,
): OrderStatusClasses {
  return ROLE_CLASSES[orderStatusRole(status)];
}
