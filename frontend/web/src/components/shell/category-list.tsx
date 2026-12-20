"use client";

import Link from "next/link";
import type { Route } from "next";
import { usePathname } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import type { Category } from "@olivin/api/generated/apps/schemas";

import { cn } from "@/lib/utils";

import { ArrowRightIcon } from "./icons";

/**
 * Grupa „Kategorie” w panelu sklepu (#495): najwyższy poziom drzewa
 * z `GET /categories/` i separator pod spodem.
 *
 * Aktywna pozycja (bieżąca strona kategorii) ma kolor `highlight`, strzałkę
 * i `aria-current="page"`. Pusta lista nie renderuje grupy.
 *
 * Args:
 *     categories: Korzenie drzewa kategorii.
 */
export function CategoryList({
  categories,
}: {
  categories: readonly Category[];
}) {
  const t = useTranslations("shell");
  const locale = useLocale();
  const pathname = usePathname();

  if (categories.length === 0) {
    return null;
  }

  return (
    <>
      <div className="flex flex-col gap-2">
        <p className="text-xs uppercase tracking-widest text-muted-foreground">
          {t("categories")}
        </p>
        <ul className="flex flex-col">
          {categories.map((category) => {
            const href = `/${locale}/categories/${category.slug}`;
            const isActive = pathname === href;

            return (
              <li key={category.id}>
                <Link
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "flex h-9 items-center justify-between gap-2 rounded-md text-base transition-colors hover:text-highlight focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ring",
                    isActive ? "text-highlight" : "text-foreground",
                  )}
                  href={href as Route}
                >
                  {category.name}
                  {isActive && <ArrowRightIcon className="size-4" />}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
      <hr className="border-border" />
    </>
  );
}
