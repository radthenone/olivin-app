"use client";

import { useTranslations } from "next-intl";
import { useFormContext } from "react-hook-form";

import type { SignupConsentsValues } from "@olivin/schemas";

import { Checkbox } from "@/components/ui/checkbox";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";

type ConsentName = "consentTerms" | "consentPrivacy" | "consentMarketing";

const CONSENTS: ConsentName[] = [
  "consentTerms",
  "consentPrivacy",
  "consentMarketing",
];

/** Zgody wymagane przez schemat `@olivin/schemas`, z dopiskiem „(wymagane)”. */
const REQUIRED_CONSENTS: ReadonlySet<ConsentName> = new Set([
  "consentTerms",
  "consentPrivacy",
]);

/**
 * Zgody przy zakładaniu konta.
 *
 * Wymagane zgody pilnuje schemat `@olivin/schemas`, a komponent tylko
 * wyświetla pola i komunikaty. Dzięki temu ten sam fragment obsłuży rejestrację
 * e-mailem i dokończenie konta z Google/Facebook. Układ wg specu #487:
 * separator nad grupą, legenda `sm` 500 i dopisek przy zgodach wymaganych.
 */
export function SignupConsents({ disabled }: { disabled?: boolean }) {
  const t = useTranslations("auth.register");
  const { control } = useFormContext<SignupConsentsValues>();

  return (
    // Separator na opakowaniu, bo `legend` przecina górną ramkę `fieldset`.
    <div className="border-t border-border pt-4">
      <fieldset className="flex flex-col gap-3">
        <legend className="text-sm font-medium text-foreground">
          {t("consentsLegend")}
        </legend>

        {CONSENTS.map((name) => (
          <FormField
            key={name}
            control={control}
            name={name}
            render={({ field }) => (
              <FormItem>
                <div className="flex items-start gap-2">
                  <FormControl>
                    <Checkbox
                      aria-required={REQUIRED_CONSENTS.has(name) || undefined}
                      checked={field.value}
                      disabled={disabled}
                      name={field.name}
                      onBlur={field.onBlur}
                      onChange={(event) => field.onChange(event.target.checked)}
                      ref={field.ref}
                    />
                  </FormControl>
                  <FormLabel className="block font-normal leading-snug text-foreground">
                    {t(name)}
                    {REQUIRED_CONSENTS.has(name) && (
                      <>
                        {" "}
                        <span className="text-muted-foreground">
                          {t("required")}
                        </span>
                      </>
                    )}
                  </FormLabel>
                </div>
                <FormMessage />
              </FormItem>
            )}
          />
        ))}
      </fieldset>
    </div>
  );
}
