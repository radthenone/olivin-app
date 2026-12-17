"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import type { Route } from "next";
import { usePathname } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";

import { Wordmark } from "@/components/brand/wordmark";
import { cn } from "@/lib/utils";

import { AccountMenu } from "./account-menu";
import { CartLink } from "./cart-link";
import { FavoritesLink } from "./favorites-link";
import { OrdersLink } from "./orders-link";
import { CloseIcon, MenuIcon } from "./icons";
import { ICON_BUTTON_CLASS } from "./icon-button";
import { LanguageSwitch } from "./language-switch";
import { applyPanelState } from "./preferences";
import { ShellLinks } from "./shell-links";
import { ThemeToggle } from "./theme-toggle";

// Stan panelu ≥ 640 px wynika z atrybutu `data-panel` na <html>: `auto`
// (serwer, bez ciasteczka) daje stan z breakpointów — zwinięty 640–1023,
// rozwinięty ≥ 1024 — a `expanded` / `collapsed` (skrypt w <head> albo klik)
// go nadpisuje. Selektory się wykluczają, więc kolejność klas nie gra roli.
const EXPANDED_ONLY =
  "hidden in-data-[panel=expanded]:sm:flex in-data-[panel=auto]:lg:flex";
const COLLAPSED_ONLY =
  "hidden in-data-[panel=collapsed]:sm:flex in-data-[panel=auto]:sm:max-lg:flex";
const PANEL_WIDTH =
  "in-data-[panel=collapsed]:sm:w-19 in-data-[panel=auto]:sm:max-lg:w-19 in-data-[panel=expanded]:sm:w-80 in-data-[panel=auto]:lg:w-80";

const PANEL_ID = "storefront-panel";
const MOBILE_MENU_ID = "storefront-mobile-menu";

const EYEBROW_CLASS = "text-xs uppercase tracking-widest text-muted-foreground";

type ShellSlots = {
  /** Grupa kategorii renderowana na serwerze (z własnym `<Suspense>`). */
  categories: ReactNode;
  /** Przełącznik kraju dostawy renderowany na serwerze (czyta cookie). */
  countrySwitch: ReactNode;
};

/** Wordmark jako link do strony głównej w bieżącym języku. */
function HomeWordmark() {
  const locale = useLocale();

  return (
    <Link
      className="rounded-md focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ring"
      href={`/${locale}` as Route}
    >
      <Wordmark className="text-2xl" />
    </Link>
  );
}

/** Sam znak „O” (asset z #497) jako link do strony głównej, 32 px. */
function HomeMark() {
  const t = useTranslations("shell");
  const locale = useLocale();

  return (
    <Link
      aria-label={t("home")}
      className="rounded-md focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ring"
      href={`/${locale}` as Route}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- SVG marki nie wymaga optymalizacji next/image */}
      <img
        alt=""
        aria-hidden="true"
        className="size-8 dark:hidden"
        src="/brand/mark-on-light.svg"
      />
      {/* eslint-disable-next-line @next/next/no-img-element -- jak wyżej */}
      <img
        alt=""
        aria-hidden="true"
        className="hidden size-8 dark:block"
        src="/brand/mark-on-dark.svg"
      />
    </Link>
  );
}

/** Panel boczny ≥ 640 px: wariant rozwinięty (320 px) i zwinięty (76 px). */
function SidePanel({ categories, countrySwitch }: ShellSlots) {
  const t = useTranslations("shell");

  return (
    // 640–1023 rozwinięty panel leży nad treścią, więc miejsce w układzie
    // rezerwujemy tylko na szerokość zwiniętego.
    <div className="hidden shrink-0 sm:block sm:max-lg:w-19">
      <aside
        className={cn(
          "z-40 flex h-dvh flex-col border-r border-border bg-background transition-[width] duration-200 motion-reduce:transition-none",
          "sm:max-lg:fixed sm:max-lg:inset-y-0 sm:max-lg:left-0 lg:sticky lg:top-0",
          "in-data-[panel=expanded]:sm:max-lg:bg-background/90 in-data-[panel=expanded]:sm:max-lg:backdrop-blur-md",
          PANEL_WIDTH,
        )}
        id={PANEL_ID}
      >
        <div className={cn(EXPANDED_ONLY, "h-full w-80 flex-col")}>
          <div className="flex h-18 shrink-0 items-center gap-2 px-4">
            <button
              aria-controls={PANEL_ID}
              aria-expanded="true"
              aria-label={t("collapseMenu")}
              className={ICON_BUTTON_CLASS}
              onClick={() => applyPanelState("collapsed")}
              type="button"
            >
              <CloseIcon className="size-5" />
            </button>
            <span className={EYEBROW_CLASS}>{t("menu")}</span>
          </div>
          <div className="shrink-0 px-7">
            <HomeWordmark />
          </div>
          <nav
            aria-label={t("mainNavigation")}
            className="flex min-h-0 flex-col gap-6 overflow-y-auto px-7 py-6"
          >
            {categories}
            <ShellLinks />
          </nav>
          <div className="mt-auto flex shrink-0 flex-col gap-3 px-7 pb-6">
            {countrySwitch}
            <div className="flex items-center gap-2">
              <AccountMenu />
              <OrdersLink />
              <FavoritesLink />
              <CartLink />
              <ThemeToggle />
              <div className="ml-auto">
                <LanguageSwitch variant="segments" />
              </div>
            </div>
          </div>
        </div>

        <div
          className={cn(COLLAPSED_ONLY, "h-full w-19 flex-col items-center")}
        >
          <div className="flex h-18 shrink-0 items-center">
            <button
              aria-controls={PANEL_ID}
              aria-expanded="false"
              aria-label={t("expandMenu")}
              className={ICON_BUTTON_CLASS}
              onClick={() => applyPanelState("expanded")}
              type="button"
            >
              <MenuIcon className="size-5" />
            </button>
          </div>
          <HomeMark />
          <div className="mt-auto flex flex-col items-center gap-2 pb-6">
            <AccountMenu />
            <OrdersLink />
            <FavoritesLink />
            <CartLink />
            <ThemeToggle />
            <LanguageSwitch variant="compact" />
          </div>
        </div>
      </aside>
    </div>
  );
}

/** Górny pasek < 640 px z menu rozwijanym pod spodem, nad treścią. */
function MobileBar({ categories, countrySwitch }: ShellSlots) {
  const t = useTranslations("shell");
  const pathname = usePathname();
  // Menu jest otwarte tylko na ścieżce, na której je otwarto: każda nawigacja
  // (także wordmarkiem w pasku) zamyka je bez efektu.
  const [openedOn, setOpenedOn] = useState<string | null>(null);
  const isOpen = openedOn === pathname;
  const toggleRef = useRef<HTMLButtonElement>(null);

  // Nasłuch na dokumencie to synchronizacja z DOM poza komponentem, więc efekt.
  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpenedOn(null);
        toggleRef.current?.focus();
      }
    };

    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [isOpen]);

  return (
    <div className="relative z-40 border-b border-border bg-background sm:hidden">
      <div className="flex h-18 items-center justify-between px-4">
        <button
          aria-controls={MOBILE_MENU_ID}
          aria-expanded={isOpen}
          aria-label={isOpen ? t("collapseMenu") : t("expandMenu")}
          className={ICON_BUTTON_CLASS}
          onClick={() => setOpenedOn(isOpen ? null : pathname)}
          ref={toggleRef}
          type="button"
        >
          {isOpen ? (
            <CloseIcon className="size-5" />
          ) : (
            <MenuIcon className="size-5" />
          )}
        </button>
        <HomeWordmark />
        <AccountMenu placement="bottom" />
      </div>
      {isOpen && (
        <div
          className="absolute inset-x-0 top-full flex max-h-dvh flex-col overflow-y-auto border-b border-border bg-background/90 backdrop-blur-md"
          id={MOBILE_MENU_ID}
          // Wybór pozycji zamyka menu, także gdy prowadzi do bieżącej strony.
          onClick={(event) => {
            if ((event.target as HTMLElement).closest("a")) {
              setOpenedOn(null);
            }
          }}
        >
          <nav
            aria-label={t("mainNavigation")}
            className="flex flex-col gap-6 px-7 py-6"
          >
            {categories}
            <ShellLinks />
          </nav>
          <div className="flex flex-col gap-3 px-7 pb-6">
            {countrySwitch}
            <div className="flex items-center gap-2">
              <OrdersLink />
              <FavoritesLink />
              <CartLink />
              <ThemeToggle />
              <div className="ml-auto">
                <LanguageSwitch variant="segments" />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Szkielet sklepu web (#495, spec `docs/design/495.md`): panel boczny
 * z logo, kategoriami i linkami, a na dole kraj dostawy, konto, motyw i język.
 *
 * < 640 px panel jest górnym paskiem z menu rozwijanym pod spodem; 640–1023
 * domyślnie zwinięty (76 px), rozwinięty leży nad treścią; ≥ 1024 domyślnie
 * rozwinięty (320 px) obok treści. Elementy zależne od danych serwera
 * (kategorie, kraj dostawy) przychodzą jako sloty z layoutu.
 *
 * Args:
 *     categories: Grupa kategorii z serwera.
 *     countrySwitch: Przełącznik kraju dostawy z serwera.
 *     children: Treść strony.
 */
export function StorefrontShell({
  categories,
  countrySwitch,
  children,
}: ShellSlots & { children: ReactNode }) {
  const t = useTranslations("shell");

  return (
    <>
      {/* Pierwszy element fokusowalny: pomija panel z nawigacją. */}
      <a
        className="sr-only focus:not-sr-only focus:block focus:bg-background focus:px-4 focus:py-3 focus:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
        href="#content"
      >
        {t("skipToContent")}
      </a>
      <div className="flex min-h-dvh flex-col sm:flex-row">
        <MobileBar categories={categories} countrySwitch={countrySwitch} />
        <SidePanel categories={categories} countrySwitch={countrySwitch} />
        {/* Strony renderują własny <main>, więc tu zwykły kontener;
            `tabIndex={-1}` pozwala skip linkowi przenieść na niego fokus. */}
        <div
          className="flex min-w-0 flex-1 flex-col outline-none"
          id="content"
          tabIndex={-1}
        >
          {children}
        </div>
      </div>
    </>
  );
}
