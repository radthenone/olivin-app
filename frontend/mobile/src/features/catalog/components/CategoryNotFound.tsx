import { ScrollView, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useTranslations } from "use-intl";
import { routes } from "@core/navigation/routes";
import { Button } from "@ui/primitives/Button";

/**
 * Widok nieznanej kategorii (`nfCat` ze specu `docs/design/583.md`).
 *
 * „Zobacz kolekcje” prowadzi do katalogu, dopóki nie ma ekranu kolekcji (#583).
 */
export function CategoryNotFound() {
  const t = useTranslations("catalog.category.notFound");
  const router = useRouter();

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerClassName="p-4"
    >
      <Text className="text-xs uppercase tracking-widest text-muted-foreground">
        {t("eyebrow")}
      </Text>
      <Text
        accessibilityRole="header"
        className="font-display text-3xl italic text-foreground"
      >
        {t("title")}
      </Text>
      <View className="mt-6 w-full max-w-md items-center gap-5 self-center">
        <Text
          accessibilityElementsHidden
          className="font-display text-display italic text-muted-foreground"
          importantForAccessibility="no"
        >
          404
        </Text>
        <Text className="text-center text-base text-muted-foreground">
          {t("description")}
        </Text>
        <View className="w-full max-w-xs gap-2.5">
          <Button onPress={() => router.replace(routes.products)}>
            {t("collectionsAction")}
          </Button>
          <Button
            onPress={() => router.dismissTo(routes.index)}
            variant="outline"
          >
            {t("homeAction")}
          </Button>
        </View>
      </View>
    </ScrollView>
  );
}
