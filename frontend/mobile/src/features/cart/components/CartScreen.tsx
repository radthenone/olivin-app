import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useRouter } from "expo-router";
import { useTranslations } from "use-intl";
import { ApiError } from "@olivin/api";
import { useCart, useCartMutations } from "@olivin/features/cart";
import { useAuthContext } from "@core/auth/auth.provider";
import { routes } from "@core/navigation/routes";
import { useThemeRoles } from "@core/theme/use-theme-roles";
import { useDeliveryCountry } from "@features/delivery-country/use-delivery-country";

import { CartContent } from "./CartContent";
import type { PromoFeedback } from "./PromoCodeForm";

interface LineError {
  itemId: string;
  message: string;
}

/**
 * Ekran koszyka mobile (#550, spec `docs/design/550.md`).
 *
 * Dostępny wyłącznie dla zalogowanego użytkownika (ADR 0042), więc koszyk gościa
 * nie jest tu obsługiwany. Każda zmiana podmienia cały koszyk z odpowiedzi API.
 */
export function CartScreen() {
  const t = useTranslations("cart");
  const router = useRouter();
  const roles = useThemeRoles();
  const { isAuthenticated, isChecking } = useAuthContext();
  const { currency } = useDeliveryCountry();

  const { cart, isLoading, isError, refetch } = useCart({
    isAuthenticated,
    isSessionReady: !isChecking,
    currency,
    guestStorage: null,
  });
  const {
    changeQuantity,
    removeItem,
    applyPromotion,
    isItemPending,
    isPromotionPending,
  } = useCartMutations({ isAuthenticated, currency, guestStorage: null });

  const [lineError, setLineError] = useState<LineError | null>(null);
  const [promoFeedback, setPromoFeedback] = useState<PromoFeedback | null>(
    null,
  );

  const handleChangeQuantity = async (itemId: string, quantity: number) => {
    setLineError(null);
    try {
      await changeQuantity({ itemId, quantity });
    } catch {
      setLineError({ itemId, message: t("quantityError") });
    }
  };

  const handleRemove = async (itemId: string) => {
    setLineError(null);
    try {
      await removeItem(itemId);
    } catch {
      setLineError({ itemId, message: t("removeError") });
    }
  };

  const handleApplyPromotion = async (code: string) => {
    setPromoFeedback(null);
    try {
      const updated = await applyPromotion(code);
      setPromoFeedback({
        kind: "applied",
        code: updated.promotionCode ?? code.trim().toUpperCase(),
      });
    } catch (error) {
      const isInvalid =
        error instanceof ApiError && error.response.status === 400;
      setPromoFeedback({ kind: isInvalid ? "invalid" : "error" });
    }
  };

  return (
    <View className="flex-1 bg-background">
      <ScrollView
        contentContainerClassName="gap-5 p-5"
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-row items-start justify-between gap-4">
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
            onPress={() => router.back()}
          >
            <Ionicons color={roles.foreground} name="close" size={20} />
          </Pressable>
        </View>

        <CartContent
          cart={cart}
          isBusy={isItemPending}
          isError={isError}
          isLoading={isLoading}
          isPromotionPending={isPromotionPending}
          lineError={lineError}
          onApplyPromotion={handleApplyPromotion}
          roles={roles}
          onChangeQuantity={handleChangeQuantity}
          onContinueShopping={() => router.back()}
          onOpenProduct={(slug) =>
            router.push(routes.productDetail(slug) as never)
          }
          onRemove={handleRemove}
          onRetry={() => void refetch()}
          promoFeedback={promoFeedback}
        />
      </ScrollView>
    </View>
  );
}
