import { messages, type Locale } from "@olivin/i18n";

import shellEn from "./messages/shell.en.json";
import shellPl from "./messages/shell.pl.json";

/**
 * Teksty szkieletu sklepu web (#495): panel boczny, motyw, język, konto.
 *
 * Mieszkają w aplikacji web, a nie we wspólnym `@olivin/i18n`, bo dotyczą
 * wyłącznie układu webu. `shell.pl.json` jest źródłem, `shell.en.json`
 * tłumaczeniem z tym samym zestawem kluczy.
 */
export const shellMessages = { pl: shellPl, en: shellEn } satisfies Record<
  Locale,
  typeof shellPl
>;

/** Przestrzeń nazw `shell` dokładana do katalogu `@olivin/i18n`. */
export type ShellMessages = { shell: typeof shellPl };

/**
 * Pełny katalog komunikatów webu dla języka.
 *
 * Args:
 *     locale: Język interfejsu.
 *
 * Returns:
 *     Wspólny katalog `@olivin/i18n` z dołożoną przestrzenią nazw `shell`.
 */
export function webMessages(locale: Locale) {
  return { ...messages[locale], shell: shellMessages[locale] };
}
