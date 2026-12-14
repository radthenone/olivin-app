import type { OrderStatusEnum } from "@olivin/api/generated/apps/schemas";
import { orderStatusRole, type OrderStatusRole } from "@olivin/features/orders";
import { useTranslations } from "next-intl";

import { cn } from "@/lib/utils";

/** Klasy kolorów plakietki dla każdej roli z `@olivin/tokens` (role z #567). */
const ROLE_CLASSES: Record<OrderStatusRole, string> = {
  "status-info": "bg-status-info-bg text-status-info-fg",
  "status-ship": "bg-status-ship-bg text-status-ship-fg",
  "status-ok": "bg-status-ok-bg text-status-ok-fg",
  muted: "bg-muted text-muted-foreground",
};

/**
 * Plakietka statusu zamówienia (spec `docs/design/552.md`).
 *
 * Kolor tylko grupuje statusy, a tekst zawsze pokazuje dokładną etykietę
 * z `orders.status`. Kropka jest dekoracyjna.
 *
 * Args:
 *     status: Etap cyklu życia zamówienia z API.
 */
export function OrderStatusBadge({ status }: { status: OrderStatusEnum }) {
  const t = useTranslations("orders.status");

  return (
    <span
      className={cn(
        "inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium",
        ROLE_CLASSES[orderStatusRole(status)],
      )}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {t(status)}
    </span>
  );
}
