"use client";

import Link from "next/link";
import type { Route } from "next";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { useForm } from "react-hook-form";

import {
  mapAllauthBodyToAuthState,
  useMfaAuthenticate,
  type MfaError,
} from "@olivin/features/auth";
import { syncDeliveryCountryOnLogin } from "@olivin/features/catalog";

import {
  AUTH_OUTLINE_BUTTON_CLASS,
  AuthCodeField,
  AuthFormCard,
  AuthFormError,
  AuthSubmitButton,
} from "./auth-form-shell";
import { mfaErrorsFromFailure } from "./mfa-errors";

import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";

type MfaFormValues = {
  code: string;
};

/**
 * Drugi składnik logowania na webie (#354).
 *
 * Allauth po poprawnym haśle zwraca flow `mfa_authenticate`, więc formularz
 * hasła przekazuje sterowanie tutaj. Poprawny kod kończy logowanie (sesja
 * odświeża się przez wspólny hook), a zły zostaje przy polu kodu. Gdy
 * oczekujące logowanie wygaśnie, `onExpired` zgłasza to rodzicowi, który
 * wraca do formularza, z którego logowanie się zaczęło (hasło albo kod).
 * Po udanym potwierdzeniu synchronizuje kraj dostawy z profilem (ADR 0035, #363).
 */
export function MfaForm({ onExpired }: { onExpired: () => void }) {
  const t = useTranslations("auth");
  const locale = useLocale();
  const router = useRouter();
  const { mutateAsync, isPending } = useMfaAuthenticate();
  const [isDone, setIsDone] = useState(false);
  const form = useForm<MfaFormValues>({ defaultValues: { code: "" } });

  const rootError = form.formState.errors.root?.message;

  function errorMessage(error: MfaError): string {
    if (error.code === "codeInvalid") {
      return t("errors.mfaCodeInvalid");
    }

    if (error.code === "tooManyAttempts") {
      return t("errors.tooManyAttempts");
    }

    return error.message ?? t("errors.mfaFailed");
  }

  function showErrors(errors: MfaError[]) {
    for (const error of errors) {
      form.setError(error.target === "code" ? "code" : "root", {
        type: "server",
        message: errorMessage(error),
      });
    }
  }

  async function onSubmit(values: MfaFormValues) {
    form.clearErrors();

    try {
      const response = await mutateAsync({ code: values.code });

      if (response.status === 200) {
        await syncDeliveryCountryOnLogin();
        form.reset();
        setIsDone(true);
        router.refresh();
        return;
      }

      // 401 bez flow `mfa_authenticate` znaczy, że allauth porzucił oczekujące
      // logowanie — kolejne kody nic nie dadzą, trzeba wrócić do hasła.
      if (mapAllauthBodyToAuthState(response.data).status !== "mfa_required") {
        onExpired();
        return;
      }

      form.setError("code", {
        type: "server",
        message: t("errors.mfaCodeInvalid"),
      });
    } catch (error) {
      const mapped = mfaErrorsFromFailure(error);
      if (mapped) {
        showErrors(mapped);
        return;
      }

      form.setError("root", {
        type: "server",
        message: t("errors.mfaFailed"),
      });
    }
  }

  if (isDone) {
    return (
      <AuthFormCard
        description={t("mfa.success")}
        eyebrow={t("eyebrow")}
        title={t("mfa.title")}
      >
        <Button asChild className={AUTH_OUTLINE_BUTTON_CLASS} variant="outline">
          <Link href={`/${locale}` as Route}>{t("mfa.backToHome")}</Link>
        </Button>
      </AuthFormCard>
    );
  }

  return (
    <AuthFormCard
      description={t("mfa.description")}
      eyebrow={t("eyebrow")}
      title={t("mfa.title")}
    >
      <Form {...form}>
        <form
          className="flex flex-col gap-4"
          noValidate
          onSubmit={form.handleSubmit(onSubmit)}
        >
          <AuthCodeField
            control={form.control}
            disabled={isPending}
            inputMode="numeric"
            label={t("mfa.code")}
            name="code"
            rules={{ required: t("errors.mfaCodeRequired") }}
          />

          <AuthFormError message={rootError} />

          <AuthSubmitButton
            isPending={isPending}
            label={t("mfa.submit")}
            pendingLabel={t("mfa.submitting")}
          />
        </form>
      </Form>
    </AuthFormCard>
  );
}
