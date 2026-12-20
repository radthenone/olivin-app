import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { Link, useLocalSearchParams, useRouter } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useThemeRoles } from "@core/theme/use-theme-roles";
import { ErrorMessage } from "@ui/feedback/ErrorMessage";
import { Button } from "@ui/primitives/Button";
import { TextField } from "@ui/primitives/TextField";
import { useVerifyEmail } from "@olivin/features/auth";
import { AuthShell } from "../components/AuthShell";
import { useVerifyEmailHoldStore } from "../verify-email-hold.store";

/**
 * Ekran weryfikacji email.
 *
 * Dlaczego istnieje:
 * backend allauth wymaga potwierdzenia kodu po signup, zanim sesja
 * stanie się w pełni uwierzytelniona.
 *
 * Po udanym potwierdzeniu pokazuje stan „Konto gotowe” z planszy `verified` (#558).
 * Odpowiedź 200 zakłada sesję, więc ekran trzyma się do kliknięcia przycisku
 * (flaga w `verify-email-hold.store`, czytana przez osłony root i `(auth)`).
 */
export function VerifyEmailScreen() {
  const params = useLocalSearchParams<{ key?: string }>();
  const router = useRouter();
  const roles = useThemeRoles();
  const verifyEmail = useVerifyEmail();
  const [key, setKey] = useState(params.key ?? "");
  const holdVerifyEmail = useVerifyEmailHoldStore((state) => state.hold);
  const releaseVerifyEmail = useVerifyEmailHoldStore((state) => state.release);

  // Odmontowanie ekranu zdejmuje trzymanie, żeby osłona nie zostawała otwarta.
  useEffect(() => () => releaseVerifyEmail(), [releaseVerifyEmail]);

  const isLoggedIn = verifyEmail.data?.status === 200;

  function handleSubmit() {
    holdVerifyEmail();
    verifyEmail.mutate({ key }, { onError: releaseVerifyEmail });
  }

  function handleContinue() {
    router.replace(isLoggedIn ? "/profile-completion" : "/login");
    releaseVerifyEmail();
  }

  if (verifyEmail.isSuccess) {
    return (
      <AuthShell title="Konto gotowe">
        <View className="gap-5">
          <View className="items-center gap-4 pt-6 pb-2">
            <View
              accessibilityElementsHidden
              className="size-16 items-center justify-center rounded-full border border-border"
              importantForAccessibility="no-hide-descendants"
            >
              <Ionicons
                color={roles.highlight}
                name="checkmark-outline"
                size={28}
              />
            </View>
            <Text
              accessibilityRole="alert"
              className="text-center font-display text-2xl italic text-foreground"
            >
              E-mail potwierdzony. Konto jest gotowe.
            </Text>
          </View>

          <Button onPress={handleContinue}>
            {isLoggedIn ? "Uzupełnij profil" : "Zaloguj się"}
          </Button>
        </View>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Potwierdź email"
      subtitle="Wpisz kod albo klucz weryfikacyjny z wiadomości email, aby dokończyć aktywację konta."
      footer={
        <Link href="/login">
          <Text className="text-center text-base text-foreground underline">
            Wróć do logowania
          </Text>
        </Link>
      }
    >
      <TextField
        autoCapitalize="none"
        editable={!verifyEmail.isPending}
        label="Kod weryfikacyjny"
        onChangeText={setKey}
        onSubmitEditing={handleSubmit}
        placeholder="Kod z wiadomości"
        returnKeyType="done"
        value={key}
      />

      <ErrorMessage
        message={
          verifyEmail.isError ? "Nie udało się potwierdzić emaila." : null
        }
      />

      <Button disabled={verifyEmail.isPending || !key} onPress={handleSubmit}>
        {verifyEmail.isPending ? "Potwierdzanie..." : "Potwierdź email"}
      </Button>
    </AuthShell>
  );
}
