import { test, expect, devices } from "@playwright/test";
import { bookVianoEvening } from "./helpers";

test.describe("boucle réservation → planning", () => {
  test.skip(({ isMobile }) => isMobile, "le client est simulé sur iPhone à l'intérieur du test");

  test("une réservation payée côté client apparaît confirmée dans le planning admin", async ({ browser, page }) => {
    const phone = await browser.newContext({ ...devices["iPhone 14"] });
    const client = await phone.newPage();
    // Dans la fenêtre de 14 jours du planning (aucun autre test ne réserve à J+3).
    await bookVianoEvening(client, new Date(Date.now() + 3 * 86_400_000).toISOString().slice(0, 10));
    await client.getByRole("button", { name: "Payer l'acompte de 144 €" }).click();
    await client.getByRole("button", { name: "Payer l'acompte (démo)" }).click();
    await expect(client.getByTestId("booking-status")).toHaveText("Confirmée");
    const reference = new URL(client.url()).pathname.split("/").pop()!;
    await phone.close();

    await page.goto("/admin/planning");
    await expect(page).toHaveURL(/\/admin\/login/);
    await page.getByLabel("Mot de passe").fill("demo-admin");
    await page.getByRole("button", { name: "Se connecter" }).click();
    await expect(page).toHaveURL(/\/admin\/planning/);
    const row = page.getByRole("row").filter({ hasText: reference });
    await expect(row).toContainText("Confirmée");
    await expect(row).toContainText("480 €");
    await expect(row).toContainText("Inès Martin");
  });

  test("mauvais mot de passe refusé", async ({ page }) => {
    await page.goto("/admin/login");
    await page.getByLabel("Mot de passe").fill("mauvais");
    await page.getByRole("button", { name: "Se connecter" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Mot de passe incorrect" })).toBeVisible();
    await page.goto("/admin/planning");
    await expect(page).toHaveURL(/\/admin\/login/);
  });
});
