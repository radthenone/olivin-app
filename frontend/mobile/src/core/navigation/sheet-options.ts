import { borderRadius } from "@olivin/tokens";
import type { Href } from "expo-router";

/** Trasy grupy `(public)` pokazywane jako arkusze od dołu. */
const SHEET_ROUTES = ["menu", "account"] as const;

/** Opcje ekranu stosu dla arkusza menu i arkusza konta (spec 498). */
export const sheetScreenOptions = {
  presentation: "formSheet" as const,
  sheetAllowedDetents: [0.85],
  sheetCornerRadius: Number.parseInt(borderRadius.xl, 10),
  sheetGrabberVisible: true,
};

/**
 * Opcje grupy `(public)` w stosie głównym.
 *
 * Dlaczego istnieje:
 * pierwszy ekran zagnieżdżonego stosu jest zawsze zwykłą kartą. Arkusz otwarty
 * ze startu jest pierwszym ekranem grupy, więc arkuszem musi zostać cała grupa.
 * Nad listą produktów arkuszem jest sam ekran, w `(public)/_layout.tsx`.
 *
 * Args:
 *     params: Parametry trasy grupy; `screen` to ekran, od którego grupa startuje.
 *
 * Returns:
 *     Opcje arkusza dla menu i konta, w pozostałych przypadkach brak zmian.
 */
export function getPublicGroupOptions(params: object | undefined) {
  const screen = params && "screen" in params ? params.screen : undefined;
  return SHEET_ROUTES.some((name) => name === screen) ? sheetScreenOptions : {};
}

/** Część routera potrzebna arkuszom. */
export interface SheetRouter {
  back: () => void;
  canGoBack: () => boolean;
  push: (href: Href) => void;
  replace: (href: Href) => void;
}

/**
 * Zamyka arkusz; otwarty wprost z adresu nie ma dokąd wrócić, więc pokazuje start.
 *
 * Args:
 *     router: Router z `useRouter`.
 */
export function closeSheet(router: SheetRouter): void {
  if (router.canGoBack()) router.back();
  else router.replace("/");
}

/**
 * Zamyka arkusz i otwiera ekran w stosie pod nim.
 *
 * Dlaczego nie `replace`: w stosie grupy pokazałby ekran docelowy wewnątrz arkusza.
 *
 * Args:
 *     router: Router z `useRouter`.
 *     href: Adres ekranu docelowego.
 */
export function openFromSheet(router: SheetRouter, href: Href): void {
  closeSheet(router);
  router.push(href);
}
