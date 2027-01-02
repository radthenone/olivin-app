import { Stack } from "expo-router";
import { sheetScreenOptions } from "@core/navigation/sheet-options";
import { useThemeRoles } from "@core/theme/use-theme-roles";

/**
 * Layout tras publicznych: katalog oraz arkusze menu i konta (ADR 0042).
 *
 * Dlaczego istnieje:
 * grupa leży poza `Stack.Protected`, więc działa bez logowania.
 */
export default function PublicLayout() {
  const roles = useThemeRoles();

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: roles.background },
      }}
    >
      <Stack.Screen name="products/index" />
      <Stack.Screen name="products/[slug]" />
      <Stack.Screen name="menu" options={sheetScreenOptions} />
      <Stack.Screen name="account" options={sheetScreenOptions} />
    </Stack>
  );
}
