import { expect, test } from "@playwright/test";

/**
 * Strona główna pokazuje hero (#496).
 *
 * Test patrzy na to, co widzi użytkownik: wordmark jako `h1`, hasło, zdjęcie
 * i CTA do kolekcji. Lokatory są zawężone do `main`, bo panel szkieletu ma
 * własny wordmark i link „Kolekcje”. Stan backendu mieszka pod `/status`
 * (`status.spec.ts`).
 */
test.describe("home page hero", () => {
  test("shows the wordmark, slogan and the collection link in Polish", async ({
    page,
  }) => {
    // Strona klienta żyje pod prefiksem języka (ADR 0035); `/` tylko przekierowuje.
    await page.goto("/pl");

    const main = page.getByRole("main");
    await expect(
      main.getByRole("heading", { level: 1, name: "Olivin" }),
    ).toBeVisible();
    await expect(main.getByText("Na zawsze Twój.")).toBeVisible();
    await expect(
      main.getByRole("img", {
        name: "Kobieta w czarnej sukni ze złotym naszyjnikiem z zawieszką i pierścionkiem",
      }),
    ).toBeVisible();

    const cta = main.getByRole("link", {
      name: "Zobacz kolekcję",
      exact: true,
    });
    await expect(cta).toHaveAttribute("href", "/pl/collections");
  });

  test("shows English texts under /en", async ({ page }) => {
    await page.goto("/en");

    const main = page.getByRole("main");
    await expect(main.getByText("Forever yours.")).toBeVisible();
    await expect(
      main.getByRole("link", { name: "View the collection", exact: true }),
    ).toHaveAttribute("href", "/en/collections");
  });
});
