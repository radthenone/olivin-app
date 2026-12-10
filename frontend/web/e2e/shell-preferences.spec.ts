import { expect, test } from "@playwright/test";

/**
 * Szkielet sklepu web (#495): język, motyw i stan panelu.
 *
 * Strona logowania nie potrzebuje danych katalogu ani sesji, więc test nie
 * zależy od backendu. Domyślny viewport (Desktop Chrome, 1280 px) to panel
 * rozwinięty obok treści.
 */
test.describe("storefront shell", () => {
  test("switches the language and stays on the same route", async ({
    page,
  }) => {
    await page.goto("/pl/login");

    await page.getByRole("link", { name: "English", exact: true }).click();

    await expect(page).toHaveURL(/\/en\/login$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(
      page.getByRole("link", { name: "Polski", exact: true }),
    ).toBeVisible();
  });

  test("starts dark and keeps the light theme after a reload", async ({
    page,
  }) => {
    await page.goto("/pl/login");
    const html = page.locator("html");
    await expect(html).toHaveClass(/\bdark\b/);

    await page.getByRole("button", { name: "Włącz jasny motyw" }).click();
    await expect(html).not.toHaveClass(/\bdark\b/);

    await page.reload();
    await expect(html).not.toHaveClass(/\bdark\b/);
    await expect(
      page.getByRole("button", { name: "Włącz ciemny motyw" }),
    ).toBeVisible();
  });

  test("collapses the panel and remembers it after a reload", async ({
    page,
  }) => {
    await page.goto("/pl/login");

    await page.getByRole("button", { name: "Zwiń menu" }).click();
    const expand = page.getByRole("button", { name: "Rozwiń menu" });
    await expect(expand).toBeVisible();
    await expect(expand).toHaveAttribute("aria-expanded", "false");

    await page.reload();
    await expect(expand).toBeVisible();
    await expect(page.getByRole("button", { name: "Zwiń menu" })).toBeHidden();
  });
});
