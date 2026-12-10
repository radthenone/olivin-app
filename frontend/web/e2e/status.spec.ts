import { expect, test } from "@playwright/test";

const liveBackend = process.env.E2E_LIVE_BACKEND === "1";

/**
 * Strona `/status` pokazuje stan zdrowia backendu (#496).
 *
 * Test patrzy na to, co widzi użytkownik: nagłówek i komunikat o stanie —
 * nie na strukturę komponentów ani nazwy klas. Lokatory są zawężone do
 * `main`, bo szkielet sklepu ma własne linki i wordmark. Odpowiedź /health/
 * jest podstawiana, chyba że E2E_LIVE_BACKEND=1; wtedy sprawdzany jest cały
 * łańcuch aż do Django.
 */
test("status page shows the backend health status", async ({ page }) => {
  if (!liveBackend) {
    await page.route("**/health/", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          status: "healthy",
          services: {
            database: "healthy",
            redis: "healthy",
            storage: "healthy",
          },
        }),
      }),
    );
  }

  await page.goto("/pl/status");

  const main = page.getByRole("main");
  await expect(
    main.getByRole("heading", { level: 1, name: "Olivin" }),
  ).toBeVisible();
  await expect(
    main.getByRole("heading", { level: 2, name: "Stan backendu" }),
  ).toBeVisible();

  const status = main.getByRole("status");
  await expect(status).toBeVisible();
  await expect(status).toContainText("Backend odpowiada: healthy");
});
