"use client";

import type { Route } from "next";
import { getImageProps } from "next/image";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";

import { Wordmark } from "@/components/brand/wordmark";
import { Button } from "@/components/ui/button";

// Pliki w `public/brand/` są już przycięte do docelowych szerokości (#496),
// więc idą bez optymalizatora: `srcset` to dokładnie te dwa pliki.
const WIDE_SRC_SET =
  "/brand/hero-wide-1280.webp 1280w, /brand/hero-wide-1856.webp 1856w";

// Kolumna treści: ≥ 1024 obok rozwiniętego panelu (320 px), 640–1023 obok
// zwiniętego (76 px); rozwinięty panel w tym zakresie leży nad treścią.
const WIDE_SIZES =
  "(min-width: 1024px) calc(100vw - 320px), calc(100vw - 76px)";

// ≥ 640: gradient od lewej z czterema punktami — Tailwind ma tylko from/via/to.
// Czyta `--background`, nie `--color-background`: ten z `:root` nie zmienia się
// w sekcji `.dark`, a sekcja hero jest zawsze ciemna.
const WIDE_GRADIENT = [
  "var(--background) 0%",
  "color-mix(in oklab, var(--background) 85%, transparent) 22%",
  "color-mix(in oklab, var(--background) 30%, transparent) 40%",
  "transparent 55%",
].join(", ");

/**
 * Hero strony głównej (#496, `docs/design/496.md`).
 *
 * Sekcja jest zawsze ciemna (klasa `dark` przełącza role), bo zdjęcie ma
 * czarne tło. Zdjęcie wybiera `<picture>`: < 640 pionowe, ≥ 640 szerokie.
 * Jedyny `h1` strony to wordmark „Olivin”.
 *
 * Returns:
 *   Sekcja hero z wordmarkiem, złotą linią, hasłem i CTA do kolekcji.
 */
export function Hero() {
  const t = useTranslations("home.hero");
  const locale = useLocale();

  const {
    props: { alt, ...portrait },
  } = getImageProps({
    alt: t("imageAlt"),
    src: "/brand/hero-portrait-461.webp",
    width: 461,
    height: 576,
    unoptimized: true,
    loading: "eager",
    fetchPriority: "high",
  });

  return (
    <section className="dark relative flex min-h-160 flex-1 flex-col justify-end overflow-hidden bg-background sm:min-h-180 sm:justify-center">
      <picture>
        <source
          media="(min-width: 640px)"
          sizes={WIDE_SIZES}
          srcSet={WIDE_SRC_SET}
        />
        <img
          {...portrait}
          alt={alt}
          className="absolute inset-0 size-full object-cover object-top sm:object-right"
        />
      </picture>

      <div
        aria-hidden="true"
        className="absolute inset-0 bg-linear-to-t from-background via-background/82 to-background/20 sm:hidden"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 hidden sm:block"
        style={{
          backgroundImage: `linear-gradient(to right, ${WIDE_GRADIENT})`,
        }}
      />

      <div className="relative flex flex-col items-start gap-8 px-6 pt-24 pb-12 sm:px-10 sm:py-16 lg:px-18 lg:py-20">
        <div className="flex flex-col gap-3">
          <h1>
            <Wordmark className="text-5xl lg:text-display" />
          </h1>
          {/* eslint-disable-next-line @next/next/no-img-element -- SVG marki nie wymaga optymalizacji next/image */}
          <img
            alt=""
            aria-hidden="true"
            className="-ml-1 h-6 w-60"
            src="/brand/gold-line.svg"
          />
        </div>

        <p className="max-w-md font-display text-3xl italic text-foreground">
          {t.rich("slogan", {
            br: () => <br className="hidden sm:inline" />,
          })}
        </p>

        <Button
          asChild
          className="h-12 self-start px-7 text-base hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ring"
        >
          <Link href={`/${locale}/collections` as Route}>{t("cta")}</Link>
        </Button>
      </div>
    </section>
  );
}
