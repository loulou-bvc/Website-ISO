import { test, expect } from "@playwright/test";

test("la page produit raconte le véhicule", async ({ page }) => {
  await page.goto("/flotte/maybach-classe-s");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Classe S/);
  await expect(page.getByText("Avec chauffeur")).toBeVisible();
  await expect(page.getByText("Sans chauffeur")).toBeVisible();
  await expect(page.getByTestId("key-specs")).toBeVisible();
});

test("la barre de réservation reste visible et mène au parcours", async ({ page }) => {
  await page.goto("/flotte/maybach-classe-s");
  await page.mouse.wheel(0, 3000);
  const bar = page.getByTestId("booking-bar");
  await expect(bar).toBeVisible();
  await expect(bar).toContainText("À partir de 110 € / heure");
  await bar.getByRole("link", { name: /réserver/i }).click();
  await expect(page).toHaveURL(/\/reserver\?vehicule=maybach-classe-s$/);
});

test("le bouton WhatsApp mentionne le véhicule consulté", async ({ page }) => {
  await page.goto("/flotte/maybach-classe-s");
  const href = await page.getByRole("link", { name: /whatsapp/i }).getAttribute("href");
  expect(decodeURIComponent(href!)).toContain("Mercedes-Maybach Classe S");
});

test("slug inconnu : 404 dans l'identité du site, non indexée", async ({ page }) => {
  const res = await page.goto("/flotte/xyz");
  // Avec Cache Components, la première visite d'un chemin inconnu peut partir en 200 (coquille streamée) :
  // Next.js ajoute alors noindex. Les visites suivantes répondent 404.
  expect([200, 404]).toContain(res?.status());
  await expect(page.getByRole("link", { name: /voir la flotte/i })).toBeVisible();
  await expect(page.locator('meta[name="robots"][content*="noindex"]')).toHaveCount(1);
});

test("affiche visible pendant le chargement du modèle", async ({ page }) => {
  await page.route("**/*.glb", async (r) => { await new Promise((ok) => setTimeout(ok, 3000)); await r.continue(); });
  await page.goto("/flotte/viano-vip-lounge");
  await expect(page.getByTestId("viewer-poster")).toBeVisible();
});
