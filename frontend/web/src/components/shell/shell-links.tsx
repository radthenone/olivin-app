"use client";

import Link from "next/link";
import type { Route } from "next";
import { usePathname } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";

import { cn } from "@/lib/utils";

/**
 * Druga grupa linków panelu (#495): „Kolekcje” i „Nowości”.
 *
 * „Nowości” prowadzą do katalogu, bo domyślne sortowanie to najnowsze.
 * Aktywny link ma kolor `highlight` i `aria-current="page"`.
 */
export function ShellLinks() {
  const t = useTranslations("shell");
  const locale = useLocale();
  const pathname = usePathname();

  const links = [
    { href: `/${locale}/collections`, label: t("collections") },
    { href: `/${locale}/products`, label: t("newArrivals") },
  ];

  return (
    <ul className="flex flex-col">
      {links.map(({ href, label }) => {
        const isActive = pathname === href;

        return (
          <li key={href}>
            <Link
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "flex h-9 items-center rounded-md text-sm transition-colors hover:text-highlight focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ring",
                isActive ? "text-highlight" : "text-muted-foreground",
              )}
              href={href as Route}
            >
              {label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
