"use client";

import Link from "next/link";
import type { Route } from "next";
import { usePathname } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";

import { cn } from "@/lib/utils";

import { ICON_BUTTON_CLASS } from "./icon-button";
import { PackageIcon } from "./icons";

/**
 * Przycisk-ikona zamówień na dole panelu bocznym (#552, spec `docs/design/552.md`).
 *
 * 44 × 44 px z ramką `border`, link do `/{locale}/orders`. Na stronie
 * zamówień ustawia `aria-current="page"` i kolor `highlight`.
 */
export function OrdersLink() {
  const t = useTranslations("shell");
  const locale = useLocale();
  const pathname = usePathname();
  const href = `/${locale}/orders`;
  const isActive = pathname === href;

  return (
    <Link
      aria-current={isActive ? "page" : undefined}
      aria-label={t("orders")}
      className={cn(
        ICON_BUTTON_CLASS,
        "border border-border",
        isActive && "text-highlight",
      )}
      href={href as Route}
    >
      <PackageIcon className="size-5" />
    </Link>
  );
}
