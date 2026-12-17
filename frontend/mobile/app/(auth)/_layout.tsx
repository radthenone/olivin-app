import { Stack } from "expo-router";
import { useAuthContext } from "@core/auth/auth.provider";
import { useThemeRoles } from "@core/theme/use-theme-roles";
import { useVerifyEmailHoldStore } from "@features/auth/verify-email-hold.store";

/**
 * Layout route group dla ekranów auth.
 *
 * Dlaczego istnieje:
 * root layout wpuszcza tu stany niepełnej autoryzacji, a ten layout
 * pilnuje, żeby użytkownik widział tylko właściwy krok flow.
 */
export default function AuthLayout() {
  const auth = useAuthContext();
  const roles = useThemeRoles();
  const canUsePrimaryAuth =
    auth.isUnauthenticated ||
    (!auth.isMfaRequired &&
      !auth.isEmailVerificationRequired &&
      !auth.isProviderSignupRequired);
  const isVerifyEmailHeld = useVerifyEmailHoldStore((state) => state.isHeld);
  const canVerifyEmail =
    auth.isUnauthenticated ||
    auth.isEmailVerificationRequired ||
    isVerifyEmailHeld;

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: roles.background },
      }}
    >
      <Stack.Protected guard={canUsePrimaryAuth}>
        <Stack.Screen name="login" />
        <Stack.Screen name="login-code" />
        <Stack.Screen name="register" />
        <Stack.Screen name="forgot-password" />
        <Stack.Screen name="reset-password" />
      </Stack.Protected>

      <Stack.Protected guard={auth.isMfaRequired}>
        <Stack.Screen name="mfa" />
      </Stack.Protected>

      <Stack.Protected guard={auth.isProviderSignupRequired}>
        <Stack.Screen name="provider-signup" />
      </Stack.Protected>

      <Stack.Protected guard={canVerifyEmail}>
        <Stack.Screen name="verify-email" />
      </Stack.Protected>
    </Stack>
  );
}
