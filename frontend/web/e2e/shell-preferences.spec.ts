import { expect, test } from "@playwright/test";

import { openAccountMenu } from "./account-menu";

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

  test("keeps the query string in the language link", async ({ page }) => {
    await page.goto("/pl/login?x=1");

    // Query dochodzi po hydracji (granica Suspense przy useSearchParams).
    await expect(
      page.getByRole("link", { name: "English", exact: true }),
    ).toHaveAttribute("href", "/en/login?x=1");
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

    await page.getByRole("button", { name: "Zwiń menu", exact: true }).click();
    const expand = page.getByRole("button", {
      name: "Rozwiń menu",
      exact: true,
    });
    await expect(expand).toBeVisible();
    await expect(expand).toHaveAttribute("aria-expanded", "false");

    await page.reload();
    await expect(expand).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Zwiń menu", exact: true }),
    ).toBeHidden();
  });

  test("keeps the theme and panel state after a soft language switch", async ({
    page,
  }) => {
    await page.goto("/pl/login");
    const html = page.locator("html");

    await page.getByRole("button", { name: "Włącz jasny motyw" }).click();
    await page.getByRole("button", { name: "Zwiń menu", exact: true }).click();
    // Zwinięty panel ma kompaktowy przełącznik języka.
    await page.getByRole("link", { name: "Zmień język na English" }).click();

    await expect(page).toHaveURL(/\/en\/login$/);
    await expect(html).toHaveAttribute("lang", "en");
    await expect(html).not.toHaveClass(/\bdark\b/);
    await expect(html).toHaveAttribute("data-panel", "collapsed");
  });

  test("skips the panel with the first Tab stop", async ({ page }) => {
    await page.goto("/pl/login");

    await page.keyboard.press("Tab");
    const skipLink = page.getByRole("link", { name: "Przejdź do treści" });
    await expect(skipLink).toBeFocused();

    await page.keyboard.press("Enter");
    await expect(page.locator("#content")).toBeFocused();
  });

  test("closes the account card with Escape and returns focus to the button", async ({
    page,
  }) => {
    test.skip(
      process.env.E2E_LIVE_BACKEND === "1",
      "Podstawianie sesji dotyczy trybu stub.",
    );

    await page.route("**/_allauth/browser/v1/auth/session", async (route) => {
      await route.fulfill({
        status: 200,
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          status: 200,
          data: {
            user: {
              id: 1,
              display: "Jan Jubiler",
              email: "jan@example.com",
              has_usable_password: true,
              username: "jan",
            },
            methods: [],
          },
          meta: { is_authenticated: true },
        }),
      });
    });

    await page.goto("/pl/login");
    await openAccountMenu(page);

    await page.keyboard.press("Escape");

    await expect(page.getByRole("button", { name: "Wyloguj" })).toBeHidden();
    await expect(page.getByRole("button", { name: "Konto" })).toBeFocused();
  });
});

test.describe("storefront shell below 640 px", () => {
  test.use({ viewport: { width: 375, height: 800 } });

  test("closes the mobile menu with Escape and returns focus to the toggle", async ({
    page,
  }) => {
    await page.goto("/pl/login");

    await page
      .getByRole("button", { name: "Rozwiń menu", exact: true })
      .click();
    const menu = page.locator("#storefront-mobile-menu");
    await expect(menu).toBeVisible();

    await page.keyboard.press("Escape");

    await expect(menu).toBeHidden();
    await expect(
      page.getByRole("button", { name: "Rozwiń menu", exact: true }),
    ).toBeFocused();
  });
});
