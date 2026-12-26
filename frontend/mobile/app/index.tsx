import { Redirect } from "expo-router";
import { useAuthContext } from "@core/auth/auth.provider";
import { StartScreen } from "@features/start/components/StartScreen";

/**
 * Ekran startowy, wspólny dla gościa i zalogowanego (ADR 0042).
 *
 * Dlaczego istnieje:
 * start leży poza osłonami tras. Przekierowuje tylko sesję w połowie logowania,
 * która czeka na MFA, dane z dostawcy albo potwierdzenie e-maila.
 */
export default function IndexRoute() {
  const auth = useAuthContext();

  if (auth.isMfaRequired) {
    return <Redirect href="/mfa" />;
  }

  if (auth.isProviderSignupRequired) {
    return <Redirect href="/provider-signup" />;
  }

  if (auth.isEmailVerificationRequired) {
    return <Redirect href="/verify-email" />;
  }

  return <StartScreen />;
}
