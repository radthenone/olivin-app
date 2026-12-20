import { Text, View } from "react-native";
import { useAuthContext } from "@core/auth/auth.provider";
import { Button } from "@ui/primitives/Button";
import { Screen } from "@ui/layout/Screen";
import { useRouter } from "expo-router";
import { useTranslations } from "use-intl";
import { routes } from "@core/navigation/routes";

/**
 * Pierwszy ekran po zalogowaniu.
 *
 * Dlaczego istnieje:
 * służy jako minimalny test pełnego przepływu session -> protected route.
 */
export default function HomeRoute() {
  const auth = useAuthContext();
  const router = useRouter();
  const t = useTranslations("home");
  const tFav = useTranslations("favorites");
  const tCart = useTranslations("cart");

  return (
    <Screen>
      <View className="gap-4">
        {/* Kolor pochodzi z @olivin/tokens przez adapter w tailwind.config.js —
            jedyne miejsce w aplikacji, gdzie widać, że łańcuch tokenów działa. */}
        <Text className="text-2xl font-semibold text-foreground">Olivin</Text>
        <Text className="text-base text-foreground">
          {auth.user?.email ?? "Zalogowany użytkownik"}
        </Text>
        <Button onPress={() => router.push(routes.products)}>
          {t("catalogLink")}
        </Button>
        <Button onPress={() => router.push(routes.favorites)} variant="outline">
          {tFav("eyebrow")}
        </Button>
        <Button onPress={() => router.push(routes.cart)} variant="outline">
          {tCart("eyebrow")}
        </Button>
        <Button onPress={() => router.push(routes.orders)} variant="outline">
          {t("ordersLink")}
        </Button>
        <Button
          onPress={() => router.push("/account-settings")}
          variant="outline"
        >
          Ustawienia konta
        </Button>
        <Button
          disabled={auth.logout.isPending}
          onPress={() => auth.logout.mutate()}
        >
          {auth.logout.isPending ? "Wylogowywanie..." : "Wyloguj"}
        </Button>
      </View>
    </Screen>
  );
}
