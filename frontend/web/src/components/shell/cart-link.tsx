"use client";

import Link from "next/link";
import type { Route } from "next";
import { usePathname } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";

import { cn } from "@/lib/utils";

import { ICON_BUTTON_CLASS } from "./icon-button";
import { CartIcon } from "./icons";

/**
 * Przycisk-ikona koszyka na dole panelu bocznego (#550).
 *
 * 44 × 44 px z ramką `border`, link do `/{locale}/cart`. Na stronie koszyka
 * ustawia `aria-current="page"` i kolor `highlight`.
 */
export function CartLink() {
  const t = useTranslations("shell");
  const locale = useLocale();
  const pathname = usePathname();
  const href = `/${locale}/cart`;
  const isActive = pathname === href;

  return (
    <Link
      aria-current={isActive ? "page" : undefined}
      aria-label={t("cart")}
      className={cn(
        ICON_BUTTON_CLASS,
        "border border-border",
        isActive && "text-highlight",
      )}
      href={href as Route}
    >
      <CartIcon className="size-5" />
    </Link>
  );
}
