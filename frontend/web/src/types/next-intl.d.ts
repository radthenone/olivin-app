import type { Locale, Messages } from "@olivin/i18n";

import type { ShellMessages } from "@/i18n/web-messages";

declare module "next-intl" {
  interface AppConfig {
    Locale: Locale;
    Messages: Messages & ShellMessages;
  }
}
