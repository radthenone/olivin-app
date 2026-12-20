import { expect, type Page } from "@playwright/test";

/**
 * Konto w panelu sklepu (#495): zalogowany klient widzi ikonę „Konto”,
 * a „Zalogowano jako …” i „Wyloguj” leżą w karcie otwieranej kliknięciem.
 */

/** Czeka, aż sesja się załaduje i panel pokaże ikonę zalogowanego klienta. */
export async function expectSignedIn(page: Page): Promise<void> {
  await expect(page.getByRole("button", { name: "Konto" })).toBeVisible();
}

/** Otwiera kartę konta i czeka na przycisk „Wyloguj”. */
export async function openAccountMenu(page: Page): Promise<void> {
  await expectSignedIn(page);
  await page.getByRole("button", { name: "Konto" }).click();
  await expect(page.getByRole("button", { name: "Wyloguj" })).toBeVisible();
}
