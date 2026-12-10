"use client";

import { Fragment, Suspense } from "react";
import Link from "next/link";
import type { Route } from "next";
import { usePathname, useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { locales } from "@olivin/i18n";

import { cn } from "@/lib/utils";

import { ICON_BUTTON_CLASS } from "./icon-button";
import { switchLocalePath } from "./preferences";

const FOCUS_CLASS =
  "focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ring";

/**
 * Przełącznik języka PL/EN (#495) przez routing next-intl (`/pl/…` ↔ `/en/…`).
 *
 * Link prowadzi do tej samej trasy w drugim języku, z tym samym query; proxy
 * next-intl zapamiętuje wybór w ciasteczku języka. `useSearchParams` przy
 * prerenderze (Cache Components) wymaga granicy `<Suspense>`, więc statyczny
 * HTML ma link bez query, a pełny adres pojawia się po hydracji.
 *
 * Args:
 *     variant: `segments` — dwa segmenty tekstowe „PL” i „EN” 44 × 44 px
 *         rozdzielone kreską (panel rozwinięty); `compact` — jeden
 *         przycisk-ikona z bieżącym językiem, klik przechodzi na drugi
 *         (panel zwinięty).
 */
export function LanguageSwitch({ variant }: { variant: SwitchVariant }) {
  return (
    <Suspense fallback={<LanguageLinks search="" variant={variant} />}>
      <LanguageLinksWithQuery variant={variant} />
    </Suspense>
  );
}

type SwitchVariant = "segments" | "compact";

/** Linki języka z bieżącym query (czyta `useSearchParams`). */
function LanguageLinksWithQuery({ variant }: { variant: SwitchVariant }) {
  const search = useSearchParams().toString();

  return <LanguageLinks search={search} variant={variant} />;
}

/** Właściwy przełącznik; `search` to query bez `?`, puste — bez query. */
function LanguageLinks({
  variant,
  search,
}: {
  variant: SwitchVariant;
  search: string;
}) {
  const t = useTranslations("shell");
  const locale = useLocale();
  const pathname = usePathname();

  if (variant === "compact") {
    const target = locales.find((code) => code !== locale) ?? locale;

    return (
      <Link
        aria-label={t(`switchLanguage.${target}`)}
        className={cn(ICON_BUTTON_CLASS, "text-sm font-medium")}
        href={switchLocalePath(pathname, target, search) as Route}
        hrefLang={target}
      >
        {locale.toUpperCase()}
      </Link>
    );
  }

  return (
    <div className="flex items-center">
      {locales.map((code, index) => (
        <Fragment key={code}>
          {index > 0 && (
            <span aria-hidden="true" className="h-5 w-px bg-border" />
          )}
          {code === locale ? (
            <span
              aria-current="true"
              className="inline-flex size-11 items-center justify-center text-sm text-highlight"
              lang={code}
            >
              {code.toUpperCase()}
            </span>
          ) : (
            <Link
              aria-label={t(`language.${code}`)}
              className={cn(
                "inline-flex size-11 items-center justify-center rounded-md text-sm text-muted-foreground transition-colors hover:text-highlight",
                FOCUS_CLASS,
              )}
              href={switchLocalePath(pathname, code, search) as Route}
              hrefLang={code}
              lang={code}
            >
              {code.toUpperCase()}
            </Link>
          )}
        </Fragment>
      ))}
    </div>
  );
}
