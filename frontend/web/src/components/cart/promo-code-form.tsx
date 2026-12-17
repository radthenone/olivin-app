"use client";

import { useId, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import {
  PROMOTION_CODE_MAX_LENGTH,
  normalizePromotionCode,
} from "@olivin/features/cart";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/** Wynik ostatniej próby aktywacji kodu promocyjnego. */
export type PromoFeedback =
  { kind: "applied"; code: string } | { kind: "invalid" } | { kind: "error" };

export interface PromoCodeFormProps {
  /** Wynik ostatniej aktywacji albo `null`, gdy klient jeszcze nie próbował. */
  feedback: PromoFeedback | null;
  /** Czy trwa zapytanie o kod promocyjny. */
  isPending: boolean;
  /** Aktywuje kod wpisany przez klienta. */
  onApply: (code: string) => Promise<void>;
}

/**
 * Pole kodu promocyjnego pod kwotami koszyka (#550, spec `docs/design/550.md`).
 *
 * Przycisk „Zastosuj” jest nieaktywny dla pustego pola i w trakcie zapytania.
 * Wynik trafia pod pole: sukces jako `status`, błąd jako `alert` z `aria-describedby`.
 *
 * Args:
 *     feedback: Wynik ostatniej aktywacji kodu.
 *     isPending: Czy zapytanie o kod jest w toku.
 *     onApply: Callback aktywacji kodu.
 */
export function PromoCodeForm({
  feedback,
  isPending,
  onApply,
}: PromoCodeFormProps) {
  const t = useTranslations("cart");
  const inputId = useId();
  const messageId = useId();
  const [value, setValue] = useState("");
  const canSubmit = !isPending && normalizePromotionCode(value) !== null;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (canSubmit) {
      void onApply(value);
    }
  };

  const message =
    feedback?.kind === "applied"
      ? t("promoApplied", { code: feedback.code })
      : feedback?.kind === "invalid"
        ? t("promoInvalid")
        : feedback?.kind === "error"
          ? t("promoError")
          : null;
  const isApplied = feedback?.kind === "applied";
  const isFailed = feedback?.kind === "invalid" || feedback?.kind === "error";

  return (
    <form className="flex flex-col gap-1.5" onSubmit={handleSubmit}>
      <label className="text-sm text-muted-foreground" htmlFor={inputId}>
        {t("promoLabel")}
      </label>
      <div className="flex gap-2">
        <Input
          aria-describedby={message ? messageId : undefined}
          aria-invalid={isFailed ? true : undefined}
          autoCapitalize="characters"
          autoComplete="off"
          className="h-11 uppercase"
          id={inputId}
          maxLength={PROMOTION_CODE_MAX_LENGTH}
          name="promoCode"
          onChange={(event) => setValue(event.target.value)}
          placeholder={t("promoPlaceholder")}
          spellCheck={false}
          value={value}
        />
        <Button
          className="h-11 px-4 text-sm"
          disabled={!canSubmit}
          type="submit"
          variant="outline"
        >
          {t("promoApply")}
        </Button>
      </div>
      {message ? (
        <p
          className={
            isApplied ? "text-xs text-highlight" : "text-sm text-destructive"
          }
          id={messageId}
          role={isApplied ? "status" : "alert"}
        >
          {isApplied ? <span aria-hidden="true">✓ </span> : null}
          {message}
        </p>
      ) : null}
    </form>
  );
}
