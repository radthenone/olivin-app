"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import { useLocale, useTranslations } from "next-intl";
import { useLogout, useSession } from "@olivin/features/auth";

import { cn } from "@/lib/utils";

import { UserIcon } from "./icons";
import { ICON_BUTTON_CLASS } from "./icon-button";

/**
 * Konto w panelu sklepu (#495) — przejęte z dawnego `SiteHeader`.
 *
 * Niezalogowany widzi przycisk-ikonę z linkiem do logowania. Zalogowany
 * otwiera kartę z „Zalogowano jako …” i przyciskiem obrysowym „Wyloguj”.
 * Karta zamyka się klawiszem Escape (fokus wraca na przycisk „Konto”)
 * i kliknięciem poza nią. Sesja pochodzi
 * z `useSession`, więc login i logout odświeżają ikonę przez unieważnienie
 * klucza Orvala.
 *
 * Args:
 *     placement: Strona, po której otwiera się karta: `top` nad przyciskiem
 *         (dół panelu bocznego) albo `bottom` pod nim (górny pasek < 640 px).
 */
export function AccountMenu({
  placement = "top",
}: {
  placement?: "top" | "bottom";
}) {
  const t = useTranslations("auth.header");
  const tShell = useTranslations("shell");
  const locale = useLocale();
  const { user, isChecking } = useSession();
  const { logout, isPending } = useLogout();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const cardId = useId();

  // Nasłuch na dokumencie to synchronizacja z DOM poza komponentem, więc efekt.
  useEffect(() => {
    if (!open) {
      return;
    }

    const closeOutside = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        // Fokus mógł być w karcie, która znika; oddajemy go przyciskowi.
        buttonRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  if (!user) {
    // Do czasu odpowiedzi sesji trzymamy miejsce, żeby ikony obok nie skakały.
    if (isChecking) {
      return <span aria-hidden="true" className="size-11 shrink-0" />;
    }

    return (
      <Link
        aria-label={t("login")}
        className={ICON_BUTTON_CLASS}
        href={`/${locale}/login` as Route}
      >
        <UserIcon className="size-5" />
      </Link>
    );
  }

  return (
    <div className="relative" ref={containerRef}>
      <button
        aria-controls={cardId}
        aria-expanded={open}
        aria-label={tShell("account")}
        className={ICON_BUTTON_CLASS}
        onClick={() => setOpen((value) => !value)}
        ref={buttonRef}
        type="button"
      >
        <UserIcon className="size-5" />
      </button>
      {open && (
        <div
          className={cn(
            "absolute z-50 flex w-64 flex-col gap-3 rounded-xl border border-border bg-popover p-4 text-popover-foreground shadow-lg",
            placement === "top"
              ? "bottom-full left-0 mb-2"
              : "top-full right-0 mt-2",
          )}
          id={cardId}
        >
          <p className="text-sm">{t("signedInAs", { name: user.display })}</p>
          <button
            className="inline-flex h-12 w-full items-center justify-center rounded-md border border-input bg-transparent text-base font-medium text-foreground transition-colors hover:border-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50"
            disabled={isPending}
            onClick={() => {
              // Nieudane wylogowanie nie może wywrócić aplikacji;
              // użytkownik zostaje na koncie i może spróbować ponownie.
              void logout()
                .then(() => setOpen(false))
                .catch(() => undefined);
            }}
            type="button"
          >
            {isPending ? t("loggingOut") : t("logout")}
          </button>
        </div>
      )}
    </div>
  );
}
