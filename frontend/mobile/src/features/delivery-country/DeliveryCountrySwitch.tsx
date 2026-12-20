import { useState } from "react";
import { FlatList, Modal, Pressable, Text, View } from "react-native";
import { useTranslations } from "use-intl";
import {
  EU_DELIVERY_COUNTRIES,
  saveProfileDeliveryCountry,
  type DeliveryCountry,
} from "@olivin/features/catalog";
import { useAuthContext } from "@core/auth/auth.provider";
import { useDeliveryCountry } from "./use-delivery-country";

/**
 * Przełącznik kraju dostawy na liście produktów (ADR 0035, #366).
 *
 * Lista zawiera wyłącznie państwa Unii Europejskiej. Wybór zapisuje się lokalnie,
 * a u zalogowanego klienta również w profilu. Waluta wynika wyłącznie z kraju,
 * więc zmiana języka jej nie zmienia.
 */
export function DeliveryCountrySwitch() {
  const t = useTranslations("delivery");
  const { isAuthenticated } = useAuthContext();
  const { country, setCountry } = useDeliveryCountry();
  const [isOpen, setIsOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSelect = (value: DeliveryCountry) => {
    setIsOpen(false);
    setError(null);
    void setCountry(value);

    if (isAuthenticated) {
      void saveProfileDeliveryCountry(value).catch(() => {
        setError(t("saveError"));
      });
    }
  };

  return (
    <View className="gap-1">
      <Pressable
        testID="delivery-country-trigger"
        accessibilityRole="button"
        accessibilityLabel={t("shipTo")}
        onPress={() => setIsOpen(true)}
        className="flex-row items-center justify-between rounded-md border border-border px-3 py-2"
      >
        <Text className="text-sm text-muted-foreground">{t("shipTo")}</Text>
        <Text className="text-sm font-medium text-foreground">
          {t(`countries.${country}`)}
        </Text>
      </Pressable>

      {error ? <Text className="text-xs text-destructive">{error}</Text> : null}

      <Modal
        visible={isOpen}
        animationType="slide"
        onRequestClose={() => setIsOpen(false)}
      >
        <View className="flex-1 bg-background p-4">
          <View className="flex-row items-center justify-between pb-4">
            <Text className="text-lg font-semibold text-foreground">
              {t("shipTo")}
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => setIsOpen(false)}
            >
              <Text className="text-sm text-brand-600">{t("close")}</Text>
            </Pressable>
          </View>
          <FlatList
            data={EU_DELIVERY_COUNTRIES}
            keyExtractor={(item) => item}
            renderItem={({ item }) => {
              const isSelected = item === country;
              return (
                <Pressable
                  testID={`delivery-country-option-${item}`}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: isSelected }}
                  onPress={() => handleSelect(item)}
                  className="flex-row items-center justify-between border-b border-border py-3"
                >
                  <Text className="text-base text-foreground">
                    {t(`countries.${item}`)}
                  </Text>
                  {isSelected ? (
                    <Text className="text-base text-brand-600">✓</Text>
                  ) : null}
                </Pressable>
              );
            }}
          />
        </View>
      </Modal>
    </View>
  );
}
