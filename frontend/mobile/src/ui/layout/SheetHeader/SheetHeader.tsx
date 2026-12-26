import { Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useTranslations } from "use-intl";
import { closeSheet } from "@core/navigation/sheet-options";
import { IconButton } from "@ui/primitives/IconButton";

/**
 * Nagłówek arkusza trasy: nadtytuł i przycisk „Zamknij”.
 *
 * Args:
 *     title: Nadtytuł arkusza.
 */
export function SheetHeader({ title }: { title: string }) {
  const t = useTranslations("catalog.filters");
  const router = useRouter();

  return (
    <View className="flex-row items-center justify-between px-5 py-2">
      <Text
        accessibilityRole="header"
        className="text-xs uppercase tracking-widest text-muted-foreground"
      >
        {title}
      </Text>
      <IconButton
        icon="close"
        label={t("close")}
        onPress={() => closeSheet(router)}
      />
    </View>
  );
}
