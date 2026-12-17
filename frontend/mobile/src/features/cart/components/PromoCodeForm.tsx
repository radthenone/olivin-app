import { useState } from "react";
import { Text, TextInput, View } from "react-native";
import { useTranslations } from "use-intl";
import type { SemanticRoles } from "@olivin/tokens";
import {
  PROMOTION_CODE_MAX_LENGTH,
  normalizePromotionCode,
} from "@olivin/features/cart";
import { cn } from "@core/styles/cn";

import { CartButton } from "./CartButton";

/** Wynik ostatniej próby aktywacji kodu promocyjnego. */
export type PromoFeedback =
  { kind: "applied"; code: string } | { kind: "invalid" } | { kind: "error" };

export interface PromoCodeFormProps {
  /** Wynik ostatniej aktywacji albo `null`, gdy klient jeszcze nie próbował. */
  feedback: PromoFeedback | null;
  /** Czy trwa zapytanie o kod promocyjny. */
  isPending: boolean;
  /** Role motywu; kolor podpowiedzi pola bierze się z nich, nie z klas. */
  roles: SemanticRoles;
  /** Aktywuje kod wpisany przez klienta. */
  onApply: (code: string) => Promise<void>;
}

/**
 * Pole kodu promocyjnego pod kwotami koszyka mobile (#550, `docs/design/550.md`).
 *
 * Błąd z API trafia pod pole, sukces jako krótki wiersz pod przyciskiem.
 * „Zastosuj” jest nieaktywne dla pustego pola i w trakcie zapytania.
 *
 * Args:
 *     feedback: Wynik ostatniej aktywacji kodu.
 *     isPending: Czy zapytanie o kod jest w toku.
 *     roles: Role motywu dla koloru podpowiedzi.
 *     onApply: Callback aktywacji kodu.
 */
export function PromoCodeForm({
  feedback,
  isPending,
  roles,
  onApply,
}: PromoCodeFormProps) {
  const t = useTranslations("cart");
  const [value, setValue] = useState("");
  const canSubmit = !isPending && normalizePromotionCode(value) !== null;

  const failure =
    feedback?.kind === "invalid"
      ? t("promoInvalid")
      : feedback?.kind === "error"
        ? t("promoError")
        : null;
  const applied =
    feedback?.kind === "applied"
      ? t("promoApplied", { code: feedback.code })
      : null;

  const submit = () => {
    if (canSubmit) {
      void onApply(value);
    }
  };

  return (
    <View className="gap-1.5">
      <Text className="text-sm text-muted-foreground">{t("promoLabel")}</Text>
      <View className="flex-row items-center gap-2">
        <TextInput
          accessibilityLabel={t("promoLabel")}
          autoCapitalize="characters"
          autoCorrect={false}
          className={cn(
            "h-11 flex-1 rounded-md border bg-card px-3.5 text-base text-foreground",
            failure ? "border-destructive" : "border-input",
          )}
          maxLength={PROMOTION_CODE_MAX_LENGTH}
          onChangeText={setValue}
          onSubmitEditing={submit}
          placeholder={t("promoPlaceholder")}
          placeholderTextColor={roles["muted-foreground"]}
          returnKeyType="send"
          value={value}
        />
        <CartButton
          className="h-11 px-4"
          disabled={!canSubmit}
          onPress={submit}
          textClassName="text-sm"
          variant="outline"
        >
          {t("promoApply")}
        </CartButton>
      </View>
      {failure ? (
        <Text accessibilityRole="alert" className="text-sm text-destructive">
          {failure}
        </Text>
      ) : null}
      {applied ? (
        <Text className="text-xs text-highlight">{`✓ ${applied}`}</Text>
      ) : null}
    </View>
  );
}
