"use client";

import Link from "next/link";
import type { Route } from "next";
import type {
  Control,
  ControllerProps,
  FieldPath,
  FieldValues,
} from "react-hook-form";

import { Button } from "@/components/ui/button";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/** Pole formularza wg style.md: `h-12`, `px-3.5`, tło `background` 40 %, tekst `base`. */
export const AUTH_FIELD_CLASS = "h-12 bg-background/40 px-3.5 md:text-base";

/** Przycisk główny wg style.md: `h-12`, pełna szerokość, hover `primary-hover`. */
export const AUTH_PRIMARY_BUTTON_CLASS =
  "h-12 w-full text-base hover:bg-primary-hover";

/**
 * Przycisk obrysowy wg style.md: jak główny, tło przezroczyste, ramka `input`,
 * hover ramki `muted-foreground` (bez złotego tła `accent`).
 */
export const AUTH_OUTLINE_BUTTON_CLASS =
  "h-12 w-full bg-transparent text-base text-foreground hover:border-muted-foreground hover:bg-transparent hover:text-foreground";

/**
 * Nagłówek panelu ekranów auth wg style.md „Panel” (#486).
 *
 * Nadtytuł, tytuł `h1` w `font-display` italic i opis, a pod nimi treść
 * w kolumnie `max-w-md` (pełna szerokość poniżej `sm`). Bez karty i bez
 * przycisku zamknięcia, bo ekran ma własny adres.
 *
 * Args:
 *     eyebrow: Nadtytuł nad tytułem (np. „Konto”).
 *     title: Tytuł widoku renderowany jako `h1`.
 *     description: Opis pod tytułem.
 *     children: Formularz albo komunikat widoku.
 */
export function AuthFormCard({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-2">
        <p className="text-xs uppercase tracking-widest text-muted-foreground">
          {eyebrow}
        </p>
        <h1 className="font-display text-3xl italic text-foreground sm:text-4xl">
          {title}
        </h1>
        <p className="max-w-md text-sm text-muted-foreground">{description}</p>
      </header>

      <div className="w-full sm:mx-auto sm:mt-2 sm:max-w-md">{children}</div>
    </div>
  );
}

/** Błąd całego formularza; bez komunikatu nic nie renderuje. */
export function AuthFormError({ message }: { message?: string }) {
  if (!message) {
    return null;
  }

  return (
    <p className="text-sm text-destructive" role="alert">
      {message}
    </p>
  );
}

/** Przycisk główny wysyłki, który w trakcie żądania pokazuje etykietę pending. */
export function AuthSubmitButton({
  isPending,
  label,
  pendingLabel,
  className,
}: {
  isPending: boolean;
  label: string;
  pendingLabel: string;
  className?: string;
}) {
  return (
    <Button
      className={cn(AUTH_PRIMARY_BUTTON_CLASS, className)}
      disabled={isPending}
      type="submit"
    >
      {isPending ? pendingLabel : label}
    </Button>
  );
}

/** Link w tekście pod formularzem (np. powrót do logowania hasłem), wyśrodkowany. */
export function AuthFormLink({
  href,
  children,
}: {
  href: Route;
  children: React.ReactNode;
}) {
  return (
    <Link
      className="rounded-sm text-center text-sm text-highlight underline underline-offset-3 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ring"
      href={href}
    >
      {children}
    </Link>
  );
}

/** Separator „lub” wg style.md: dwie linie `border` z tekstem pośrodku. */
export function AuthFormSeparator({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-3 text-sm text-muted-foreground">
      <span aria-hidden="true" className="flex-1 border-t border-border" />
      {label}
      <span aria-hidden="true" className="flex-1 border-t border-border" />
    </div>
  );
}

/**
 * Pole jednorazowego kodu wg style.md, wspólne dla MFA, logowania kodem
 * i potwierdzenia e-maila.
 *
 * Args:
 *     inputMode: Klawiatura ekranowa; `numeric` tylko dla kodów z samych cyfr
 *         (MFA), bo kody z e-maila allauth zawierają też litery.
 *     rules: Reguły walidacji react-hook-form przekazywane do pola.
 */
export function AuthCodeField<T extends FieldValues>({
  control,
  name,
  label,
  disabled,
  inputMode,
  rules,
}: {
  control: Control<T>;
  name: FieldPath<T>;
  label: string;
  disabled: boolean;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
  rules?: ControllerProps<T>["rules"];
}) {
  return (
    <FormField
      control={control}
      name={name}
      rules={rules}
      render={({ field }) => (
        <FormItem>
          <FormLabel>{label}</FormLabel>
          <FormControl>
            <Input
              autoComplete="one-time-code"
              className={cn(
                AUTH_FIELD_CLASS,
                "text-center font-mono text-lg tracking-widest md:text-lg",
              )}
              disabled={disabled}
              inputMode={inputMode}
              {...field}
            />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}
