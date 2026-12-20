import type { Metadata } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import {
  getMessages,
  getTranslations,
  setRequestLocale,
} from "next-intl/server";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { routing } from "@/i18n/routing";
import { DeliveryCountrySwitchLoader } from "@/components/shell/delivery-country-switch-loader";
import { PREFERENCES_SCRIPT } from "@/components/shell/preferences";
import { PreferencesSync } from "@/components/shell/preferences-sync";
import {
  ShellCategories,
  ShellCategoriesSkeleton,
} from "@/components/shell/shell-categories";
import { StorefrontShell } from "@/components/shell/storefront-shell";
import { Skeleton } from "@/components/ui/skeleton";

import "../globals.css";
import { Providers } from "./providers";

// Kroje z `@olivin/tokens` ładuje next/font. Zmienne trafiają na <html>, a
// tokens.css czyta je przez `var(--font-…)`. Latin-ext to polskie znaki.
// Playfair w tym sklepie występuje tylko kursywą (style.md, Typografia).
const playfairDisplay = Playfair_Display({
  subsets: ["latin", "latin-ext"],
  style: "italic",
  variable: "--font-playfair-display",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin", "latin-ext"],
  variable: "--font-inter",
  display: "swap",
});

type LocaleLayoutProps = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: LocaleLayoutProps): Promise<Metadata> {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  const t = await getTranslations({ locale, namespace: "home" });

  return {
    title: t("title"),
    description: t("description"),
  };
}

export default async function LocaleLayout({
  children,
  params,
}: LocaleLayoutProps) {
  const { locale } = await params;

  // Nieznany prefiks to nie jest strona sklepu — oddajemy 404 zamiast
  // renderować polski interfejs pod adresem, który nic nie znaczy.
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);
  const messages = await getMessages();

  // Ciemny motyw jest domyślny: klasa `dark` na <html> przełącza role z tokens.css,
  // a jasny działa po jej zdjęciu. `data-panel="auto"` oddaje stan panelu
  // breakpointom. Ciasteczka `theme` i `panel` czyta skrypt w <head> przed
  // pierwszym malowaniem — odczyt cookie tutaj zrobiłby dynamiczną każdą
  // stronę pod layoutem (Cache Components, ADR 0034). Skrypt zmienia <html>
  // przed hydracją, stąd `suppressHydrationWarning`. Po miękkiej zmianie
  // języka <html> się remontuje bez skryptu, więc to samo robi `PreferencesSync`.
  return (
    <html
      className={`dark ${playfairDisplay.variable} ${inter.variable}`}
      data-panel="auto"
      lang={locale}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: PREFERENCES_SCRIPT }} />
      </head>
      <body className="font-body antialiased">
        <PreferencesSync />
        <NextIntlClientProvider locale={locale} messages={messages}>
          <Providers>
            <StorefrontShell
              categories={
                <Suspense fallback={<ShellCategoriesSkeleton />}>
                  <ShellCategories locale={locale} />
                </Suspense>
              }
              countrySwitch={
                <Suspense fallback={<Skeleton className="h-18 w-full" />}>
                  <DeliveryCountrySwitchLoader />
                </Suspense>
              }
            >
              {children}
            </StorefrontShell>
          </Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
