import type { Locale } from "@olivin/i18n";
import { NextIntlClientProvider } from "next-intl";
import { renderToStaticMarkup } from "react-dom/server";

import { webMessages } from "@/i18n/web-messages";

/**
 * Markup komponentu szkieletu w kontekście next-intl z pełnym katalogiem
 * webu (wspólny `@olivin/i18n` + przestrzeń `shell`).
 */
export function renderShell(
  ui: React.ReactNode,
  locale: Locale = "pl",
): string {
  return renderToStaticMarkup(
    <NextIntlClientProvider
      locale={locale}
      messages={webMessages(locale)}
      onError={() => {}}
      timeZone="Europe/Warsaw"
    >
      {ui}
    </NextIntlClientProvider>,
  );
}
