import {
  ActivityIndicator,
  FlatList,
  Pressable,
  Text,
  View,
} from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useRouter } from "expo-router";
import { useTranslations } from "use-intl";
import type { Order } from "@olivin/api/generated/apps/schemas";
import { useOrdersInfinite } from "@olivin/features/orders";
import { useAuthContext } from "@core/auth/auth.provider";
import { routes } from "@core/navigation/routes";
import { useThemeRoles } from "@core/theme/use-theme-roles";
import { Button } from "@ui/primitives/Button";

import { OrderRow } from "./OrderRow";

/** Szkielet listy podczas pierwszego ładowania; region zajęty dla czytników ekranu. */
function OrdersSkeleton() {
  const t = useTranslations("orders");

  return (
    <View
      accessibilityLabel={t("loading")}
      accessibilityState={{ busy: true }}
      className="gap-4"
    >
      {[0, 1, 2].map((index) => (
        <View className="gap-2 border-b border-border py-4" key={index}>
          <View className="h-4 w-1/2 rounded bg-card" />
          <View className="h-3 w-1/3 rounded bg-card" />
        </View>
      ))}
    </View>
  );
}

interface OrdersEmptyStateProps {
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  onContinueShopping: () => void;
}

/** Stan listy bez wierszy: szkielet, błąd z ponowieniem albo brak zamówień. */
function OrdersEmptyState({
  isLoading,
  isError,
  onRetry,
  onContinueShopping,
}: OrdersEmptyStateProps) {
  const t = useTranslations("orders");

  if (isLoading) {
    return <OrdersSkeleton />;
  }

  if (isError) {
    return (
      <View className="items-start gap-3">
        <Text className="text-sm text-destructive">{t("loadError")}</Text>
        <Button onPress={onRetry} variant="outline">
          {t("retry")}
        </Button>
      </View>
    );
  }

  return (
    <View className="items-start gap-2">
      <Text className="text-sm text-muted-foreground">{t("empty")}</Text>
      <Pressable accessibilityRole="link" onPress={onContinueShopping}>
        <Text className="text-sm text-highlight underline">
          {t("continueShopping")}
        </Text>
      </Pressable>
    </View>
  );
}

/** Nagłówek listy: nazwa sekcji i powrót. Przewija się razem z listą. */
function OrdersHeader({ onBack }: { onBack: () => void }) {
  const t = useTranslations("orders");
  const roles = useThemeRoles();

  return (
    <View className="mb-5 flex-row items-start justify-between gap-4">
      <View className="flex-1 gap-1">
        <Text className="text-xs uppercase tracking-widest text-muted-foreground">
          {t("eyebrow")}
        </Text>
        <Text className="font-display text-3xl italic text-foreground">
          {t("title")}
        </Text>
      </View>
      <Pressable
        accessibilityLabel={t("back")}
        accessibilityRole="button"
        className="h-11 w-11 items-center justify-center rounded-md border border-border"
        onPress={onBack}
      >
        <Ionicons color={roles.foreground} name="close" size={20} />
      </Pressable>
    </View>
  );
}

/**
 * Lista zamówień klienta na mobile (#552, spec `docs/design/552.md`).
 *
 * Dostępna wyłącznie dla zalogowanego użytkownika (ADR 0042). Nagłówek jest
 * częścią przewijanej listy; stany ładowania, błędu i pustej listy idą przez
 * `ListEmptyComponent`, a kolejne strony dociąga `onEndReached`.
 */
export function OrdersScreen() {
  const router = useRouter();
  const roles = useThemeRoles();
  const { isAuthenticated, isChecking } = useAuthContext();
  const {
    data,
    isPending,
    isError,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
    refetch,
  } = useOrdersInfinite({ isAuthenticated, isSessionReady: !isChecking });

  const orders: Order[] = data?.pages.flatMap((page) => page.results) ?? [];

  const handleEndReached = () => {
    if (hasNextPage && !isFetchingNextPage) {
      void fetchNextPage();
    }
  };

  const handleContinueShopping = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace(routes.products);
  };

  return (
    <View className="flex-1 bg-background">
      <FlatList
        contentContainerClassName="p-5"
        data={orders}
        keyExtractor={(order) => order.id}
        renderItem={({ item }) => (
          <OrderRow
            order={item}
            onDetails={(number) =>
              router.push(routes.orderDetail(number) as never)
            }
          />
        )}
        onEndReached={handleEndReached}
        onEndReachedThreshold={0.5}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={<OrdersHeader onBack={() => router.back()} />}
        ListEmptyComponent={
          <OrdersEmptyState
            isError={isError}
            isLoading={isPending}
            onContinueShopping={handleContinueShopping}
            onRetry={() => void refetch()}
          />
        }
        ListFooterComponent={
          isFetchingNextPage ? (
            <View className="py-4">
              <ActivityIndicator color={roles.highlight} />
            </View>
          ) : null
        }
      />
    </View>
  );
}
