import { Text, View } from "react-native";
import { useLocale, useTranslations } from "use-intl";
import type { Order } from "@olivin/api/generated/apps/schemas";
import { countOrderPieces, formatOrderDate } from "@olivin/features/orders";
import { formatMoney } from "@olivin/money";
import { Button } from "@ui/primitives/Button";

import { orderStatusClasses } from "../order-status-classes";

/** Plakietka statusu: kolor z roli, etykieta z tłumaczeń. */
function OrderStatusBadge({ status }: { status: Order["status"] }) {
  const t = useTranslations("orders.status");
  const classes = orderStatusClasses(status);

  return (
    <View
      className={`flex-row items-center gap-1.5 rounded-full px-2.5 py-1 ${classes.container}`}
    >
      <View className={`size-1.5 rounded-full ${classes.dot}`} />
      <Text className={`text-xs font-medium ${classes.text}`}>{t(status)}</Text>
    </View>
  );
}

interface OrderRowProps {
  order: Order;
  onDetails: (number: string) => void;
}

/** Wiersz listy zamówień: numer, data i liczba sztuk, status, suma i przycisk szczegółów. */
export function OrderRow({ order, onDetails }: OrderRowProps) {
  const t = useTranslations("orders");
  const locale = useLocale();
  const pieces = countOrderPieces(order.items);

  return (
    <View className="gap-3 border-b border-border py-4">
      <View className="flex-row items-start justify-between gap-3">
        <View className="flex-1 gap-1">
          <Text className="text-base font-semibold text-foreground">
            {t("orderNumber", { number: order.number })}
          </Text>
          <Text className="text-sm text-muted-foreground">
            {`${formatOrderDate(order.createdAt, locale)} · ${t("pieces", { count: pieces })}`}
          </Text>
        </View>
        <OrderStatusBadge status={order.status} />
      </View>
      <View className="flex-row items-center justify-between gap-3">
        <Text className="text-base font-semibold text-foreground">
          {formatMoney(order.total, locale)}
        </Text>
        <Button onPress={() => onDetails(order.number)} variant="outline">
          {t("details")}
        </Button>
      </View>
    </View>
  );
}
