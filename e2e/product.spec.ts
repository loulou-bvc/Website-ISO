import { test, expect } from "@playwright/test";

test("la page produit raconte le véhicule", async ({ page }) => {
  await page.goto("/flotte/maybach-classe-s");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Classe S/);
  await expect(page.getByRole("button", { name: "Avec chauffeur" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Sans chauffeur" })).toBeVisible();
  await expect(page.getByTestId("key-specs")).toBeVisible();
});

test("la barre de réservation reste visible et mène au parcours", async ({ page }) => {
  await page.goto("/flotte/maybach-classe-s");
  await page.mouse.wheel(0, 3000);
  const bar = page.getByTestId("booking-bar");
  await expect(bar).toBeVisible();
  await expect(bar).toContainText("110 € / heure");
  await bar.getByRole("link", { name: /réserver/i }).click();
  await expect(page).toHaveURL(/\/reserver\?vehicule=maybach-classe-s&mode=chauffeur$/);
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

test("réduction des animations : les arguments du récit sont empilés, lisibles", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/flotte/amg-g63");
  const points = page.locator("[data-story-point]");
  await expect(points).toHaveCount(3);
  const boxes = await points.evaluateAll((els) => els.map((e) => e.getBoundingClientRect().top));
  expect(new Set(boxes.map(Math.round)).size).toBe(3);
});

test("Maybach : le tarif suit le mode choisi", async ({ page }) => {
  await page.goto("/flotte/maybach-classe-s");
  const bar = page.getByTestId("booking-bar");
  await expect(bar).toContainText("110 € / heure");
  await bar.getByRole("button", { name: "Sans chauffeur" }).click();
  await expect(bar).toContainText(/1\s400 € \/ jour/);
  await expect(bar.getByRole("link", { name: /réserver/i })).toHaveAttribute("href", "/reserver?vehicule=maybach-classe-s&mode=self");
});

test("Cullinan sans chauffeur : sur demande, demande de devis", async ({ page }) => {
  await page.goto("/flotte/rolls-royce-cullinan");
  const bar = page.getByTestId("booking-bar");
  await bar.getByRole("button", { name: "Sans chauffeur" }).click();
  await expect(bar).toContainText("Sur demande");
  await expect(bar.getByRole("link", { name: "Demander un devis" })).toHaveAttribute("href", "/reserver?vehicule=rolls-royce-cullinan&mode=self");
});
