"use client";

import Link from "next/link";
import type { Route } from "next";
import { usePathname } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";

import { cn } from "@/lib/utils";

import { ICON_BUTTON_CLASS } from "./icon-button";
import { HeartIcon } from "./icons";

/**
 * Przycisk-ikona ulubionych na dole panelu bocznego (#551).
 *
 * 44 × 44 px z ramką `border`, link do `/{locale}/favorites`. Na stronie
 * ulubionych ustawia `aria-current="page"` i kolor `highlight`.
 */
export function FavoritesLink() {
  const t = useTranslations("shell");
  const locale = useLocale();
  const pathname = usePathname();
  const href = `/${locale}/favorites`;
  const isActive = pathname === href;

  return (
    <Link
      aria-current={isActive ? "page" : undefined}
      aria-label={t("favorites")}
      className={cn(
        ICON_BUTTON_CLASS,
        "border border-border",
        isActive && "text-highlight",
      )}
      href={href as Route}
    >
      <HeartIcon className="size-5" />
    </Link>
  );
}
