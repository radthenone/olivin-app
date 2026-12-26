import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useRouter } from "expo-router";
import { useTranslations } from "use-intl";
import { flattenCategories } from "@olivin/features/catalog";
import { routes } from "@core/navigation/routes";
import { useThemeRoles } from "@core/theme/use-theme-roles";
import { useCatalogCategories } from "../hooks/use-catalog-categories";
import { ProductErrorView } from "./ProductErrorView";

/**
 * Lista kategorii w arkuszu menu (#365): całe drzewo jako płaska lista,
 * rodzic przed dziećmi, bez wcięć.
 *
 * Wybór zastępuje arkusz listą produktów, więc powrót nie otwiera menu ponownie.
 */
export function CategoryMenu() {
  const t = useTranslations("catalog");
  const router = useRouter();
  const roles = useThemeRoles();
  const { data, isPending, isError, error, refetch } = useCatalogCategories();

  return (
    <View className="flex-1 bg-background">
      <View className="flex-row items-center justify-between px-5 py-2">
        <Text
          accessibilityRole="header"
          className="text-xs uppercase tracking-widest text-muted-foreground"
        >
          {t("category.heading")}
        </Text>
        <Pressable
          accessibilityLabel={t("filters.close")}
          accessibilityRole="button"
          className="size-11 items-center justify-center rounded-full border border-input"
          onPress={() => router.back()}
        >
          <Ionicons color={roles.foreground} name="close" size={20} />
        </Pressable>
      </View>
      {isPending ? <ActivityIndicator color={roles.highlight} /> : null}
      {isError && !data ? (
        <ProductErrorView error={error} onRetry={() => void refetch()} />
      ) : null}
      <ScrollView contentContainerClassName="px-5 pb-7">
        {flattenCategories(data ?? []).map((category) => (
          <Pressable
            key={category.id}
            accessibilityRole="link"
            className="h-12 justify-center"
            onPress={() =>
              router.replace(routes.categoryProducts(category.slug) as never)
            }
          >
            <Text className="text-base text-foreground">{category.name}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}
