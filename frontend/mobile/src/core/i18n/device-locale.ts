import { defaultLocale, isLocale, type Locale } from "@olivin/i18n";

/**
 * Dopasowuje znacznik języka urządzenia do języków aplikacji.
 *
 * Args:
 *     tag: Znacznik BCP 47, np. `en-GB`.
 *
 * Returns:
 *     Obsługiwany język albo domyślny, gdy urządzenie ma inny.
 */
export function matchDeviceLocale(tag: string | undefined): Locale {
  const language = tag?.split("-")[0]?.toLowerCase();
  return isLocale(language) ? language : defaultLocale;
}

/**
 * Odczytuje język urządzenia z `Intl`, bez dodatkowej biblioteki.
 *
 * Returns:
 *     Język aplikacji pasujący do urządzenia.
 */
export function getDeviceLocale(): Locale {
  return matchDeviceLocale(Intl.DateTimeFormat().resolvedOptions().locale);
}
