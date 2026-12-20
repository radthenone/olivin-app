"use client";

import { useTranslations } from "next-intl";

import { cn } from "@/lib/utils";

import { MoonIcon, SunIcon } from "./icons";
import { ICON_BUTTON_CLASS } from "./icon-button";
import { applyTheme } from "./preferences";

/**
 * Przełącznik motywu ciemny/jasny (#495, wg style.md: przycisk-ikona 44 px).
 *
 * Renderuje oba przyciski, a widoczny wybiera CSS po klasie `dark` na
 * `<html>`. Dzięki temu serwer i przeglądarka renderują to samo, a ikona
 * zgadza się z motywem ustawionym przez skrypt w `<head>` od pierwszej
 * klatki. W ciemnym motywie widać słońce („Włącz jasny motyw”), w jasnym
 * księżyc („Włącz ciemny motyw”).
 */
export function ThemeToggle() {
  const t = useTranslations("shell");

  return (
    <>
      <button
        aria-label={t("lightTheme")}
        className={cn(ICON_BUTTON_CLASS, "hidden dark:inline-flex")}
        onClick={() => applyTheme("light")}
        type="button"
      >
        <SunIcon className="size-5" />
      </button>
      <button
        aria-label={t("darkTheme")}
        className={cn(ICON_BUTTON_CLASS, "dark:hidden")}
        onClick={() => applyTheme("dark")}
        type="button"
      >
        <MoonIcon className="size-5" />
      </button>
    </>
  );
}
