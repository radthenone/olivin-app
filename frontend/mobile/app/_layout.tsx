import "../styles/global.css";
import { useEffect, useState } from "react";
import { StatusBar } from "expo-status-bar";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useFonts } from "expo-font";
import { useColorScheme } from "nativewind";
import { Platform } from "react-native";
import { QueryClientProvider } from "@tanstack/react-query";
import {
  SafeAreaProvider,
  initialWindowMetrics,
} from "react-native-safe-area-context";
import { PortalHost } from "@rn-primitives/portal";
import { queryClient } from "@core/query/query-client";
import { AuthProvider, useAuthContext } from "@core/auth/auth.provider";
import { SafeView } from "@ui/layout/SafeView";
import { configureMobileApi } from "@core/api/transport";
import { AppIntlProvider } from "@core/i18n";
import { getPublicGroupOptions } from "@core/navigation/sheet-options";
import { useDevicePreferencesStore } from "@core/preferences/device-preferences.store";
import { DEFAULT_MOBILE_THEME, setMobileTheme } from "@core/theme/color-scheme";
import { useThemeRoles } from "@core/theme/use-theme-roles";
import { resolveAuthRouteAccess } from "@features/auth/auth-route-access";
import { useVerifyEmailHoldStore } from "@features/auth/verify-email-hold.store";

// Transport musi być podłączony, zanim którykolwiek ekran wykona żądanie —
// stąd wywołanie w module, a nie w efekcie komponentu.
configureMobileApi();

// Motyw ustawiamy w module, zanim wyrenderuje się pierwszy ekran. Splash trzymamy
// do czasu załadowania fontów marki (#494) oraz zapisanego motywu i języka (#498).
setMobileTheme(DEFAULT_MOBILE_THEME);
void SplashScreen.preventAutoHideAsync().catch(() => {});

/**
 * Główny layout aplikacji.
 *
 * Dlaczego istnieje:
 * tu spinamy globalne providery, fonty marki oraz ochronę route groups w Expo Router.
 */
export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    "Playfair Display": require("../assets/fonts/PlayfairDisplay-Italic.ttf"),
    // shortcut: jeden plik zmienny — Android ignoruje fontWeight własnej rodziny;
    // statyczne wagi Inter dodać, gdy test na urządzeniu to pokaże.
    Inter: require("../assets/fonts/Inter.ttf"),
  });
  const [preferencesReady, setPreferencesReady] = useState(false);
  const { colorScheme } = useColorScheme();
  const isReady = preferencesReady && (fontsLoaded || Boolean(fontError));

  useEffect(() => {
    void useDevicePreferencesStore
      .getState()
      .hydrate()
      .finally(() => setPreferencesReady(true));
  }, []);

  useEffect(() => {
    if (isReady) {
      void SplashScreen.hideAsync();
    }
  }, [isReady]);

  if (!isReady) {
    return null;
  }

  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      {/* expo-status-bar 57 nie ma backgroundColor — tło paska wynika z edge-to-edge. */}
      <StatusBar style={colorScheme === "light" ? "dark" : "light"} />
      <QueryClientProvider client={queryClient}>
        <AppIntlProvider>
          <AuthProvider>
            <RootNavigator />
          </AuthProvider>
        </AppIntlProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}

function RootNavigator() {
  const auth = useAuthContext();
  const roles = useThemeRoles();
  const isVerifyEmailHeld = useVerifyEmailHoldStore((state) => state.isHeld);

  if (auth.isChecking) {
    return null;
  }

  const { canAccessAuthRoutes } = resolveAuthRouteAccess(
    auth,
    isVerifyEmailHeld,
  );

  const stack = (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: roles.background },
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="authredirect" />
      <Stack.Screen name="oauthredirect" />
      <Stack.Screen name="authorize" />
      <Stack.Screen
        name="(public)"
        options={({ route }) => getPublicGroupOptions(route.params)}
      />

      <Stack.Protected guard={auth.isAuthenticated}>
        <Stack.Screen name="(app)" />
      </Stack.Protected>

      <Stack.Protected guard={canAccessAuthRoutes}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
    </Stack>
  );

  // PortalHost na końcu korzenia: tu renderują się Dialog i Select (RNR).
  if (Platform.OS === "web") {
    return (
      <>
        {stack}
        <PortalHost />
      </>
    );
  }

  return (
    <SafeView
      className="bg-background"
      style={{ backgroundColor: roles.background }}
    >
      {stack}
      <PortalHost />
    </SafeView>
  );
}
