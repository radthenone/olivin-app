"use client";

import Link from "next/link";
import type { Route } from "next";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { useForm } from "react-hook-form";

import {
  mapAllauthBodyToAuthState,
  mapLoginErrors,
  useLogin,
  type LoginError,
} from "@olivin/features/auth";
import { syncDeliveryCountryOnLogin } from "@olivin/features/catalog";

import {
  AUTH_FIELD_CLASS,
  AUTH_OUTLINE_BUTTON_CLASS,
  AuthFormCard,
  AuthFormError,
  AuthFormSeparator,
  AuthSubmitButton,
} from "./auth-form-shell";
import { loginErrorsFromFailure } from "./login-errors";
import { MfaForm } from "./mfa-form";
import { ProviderButtons } from "./provider-buttons";

import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";

type LoginFormValues = {
  email: string;
  password: string;
};

/**
 * Formularz logowania e-mailem i hasłem.
 *
 * Sekcja domenowa: zna hooki auth i katalog tekstów, a wygląd składa wyłącznie
 * z komponentów `ui/`. Plik trasy tylko ją umieszcza na stronie. Układ wg
 * `docs/design/486.md`: pola, przycisk główny, separator „lub”, logowanie kodem,
 * logowanie społecznościowe (#355) i link do rejestracji.
 * Po poprawnym zalogowaniu synchronizuje kraj dostawy z profilem (ADR 0035, #363).
 */
export function LoginForm() {
  const t = useTranslations("auth");
  const locale = useLocale();
  const router = useRouter();
  const { login, isPending } = useLogin();
  const [isMfaRequired, setIsMfaRequired] = useState(false);
  const form = useForm<LoginFormValues>({
    defaultValues: { email: "", password: "" },
  });

  const rootError = form.formState.errors.root?.message;

  function errorMessage(error: LoginError): string {
    if (error.code === "invalidCredentials") {
      return t("errors.invalidCredentials");
    }

    if (error.code === "tooManyAttempts") {
      return t("errors.tooManyAttempts");
    }

    return error.message ?? t("errors.generic");
  }

  async function onSubmit(values: LoginFormValues) {
    form.clearErrors();

    try {
      const response = await login(values);

      if (response.status === 200) {
        await syncDeliveryCountryOnLogin();
        form.reset();
        router.refresh();
        return;
      }

      // Allauth po poprawnym haśle może wymagać drugiego składnika — wtedy
      // zamiast błędu logowania pokazujemy ekran MFA.
      if (mapAllauthBodyToAuthState(response.data).status === "mfa_required") {
        setIsMfaRequired(true);
        return;
      }

      showErrors(mapLoginErrors(response.data));
    } catch (error) {
      // Backend może odrzucić logowanie błędem 400 z listą pól — wtedy
      // pokazujemy je przy właściwych polach, a nie jako ogólny komunikat.
      const fieldErrors = loginErrorsFromFailure(error);
      if (fieldErrors) {
        showErrors(fieldErrors);
        return;
      }

      form.setError("root", { type: "server", message: t("errors.generic") });
    }
  }

  function showErrors(errors: LoginError[]) {
    for (const error of errors) {
      form.setError(error.target === "form" ? "root" : error.target, {
        type: "server",
        message: errorMessage(error),
      });
    }
  }

  function onMfaExpired() {
    setIsMfaRequired(false);
    form.setError("root", { type: "server", message: t("errors.mfaExpired") });
  }

  if (isMfaRequired) {
    return <MfaForm onExpired={onMfaExpired} />;
  }

  return (
    <AuthFormCard
      description={t("login.description")}
      eyebrow={t("eyebrow")}
      title={t("login.title")}
    >
      <div className="flex flex-col gap-4">
        <Form {...form}>
          <form
            className="flex flex-col gap-4"
            noValidate
            onSubmit={form.handleSubmit(onSubmit)}
          >
            <FormField
              control={form.control}
              name="email"
              rules={{
                required: t("errors.emailRequired"),
                pattern: {
                  value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                  message: t("errors.emailInvalid"),
                },
              }}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("login.email")}</FormLabel>
                  <FormControl>
                    <Input
                      autoComplete="email"
                      className={AUTH_FIELD_CLASS}
                      disabled={isPending}
                      type="email"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="password"
              rules={{ required: t("errors.passwordRequired") }}
              render={({ field }) => (
                <FormItem>
                  <div className="flex items-center justify-between gap-2">
                    <FormLabel>{t("login.password")}</FormLabel>
                    <Link
                      className="rounded-sm text-sm text-highlight focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ring"
                      href={`/${locale}/reset-password` as Route}
                    >
                      {t("login.forgotPassword")}
                    </Link>
                  </div>
                  <FormControl>
                    <Input
                      autoComplete="current-password"
                      className={AUTH_FIELD_CLASS}
                      disabled={isPending}
                      type="password"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <AuthFormError message={rootError} />

            <AuthSubmitButton
              className="mt-1"
              isPending={isPending}
              label={t("login.submit")}
              pendingLabel={t("login.submitting")}
            />
          </form>
        </Form>

        <AuthFormSeparator label={t("login.or")} />

        <Button asChild className={AUTH_OUTLINE_BUTTON_CLASS} variant="outline">
          <Link href={`/${locale}/login/code` as Route}>
            {t("login.codeLink")}
          </Link>
        </Button>

        <ProviderButtons />

        <p className="text-center text-sm text-muted-foreground">
          {t("login.noAccount")}{" "}
          <Link
            className="rounded-sm text-highlight underline underline-offset-3 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ring"
            href={`/${locale}/register` as Route}
          >
            {t("login.registerLink")}
          </Link>
        </p>
      </div>
    </AuthFormCard>
  );
}
