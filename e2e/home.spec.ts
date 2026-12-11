import { test, expect } from "@playwright/test";

test("l'accueil présente la flotte et mène à une fiche", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const cards = page.getByTestId("vehicle-card");
  await expect(cards).toHaveCount(7);
  await cards.first().click();
  await expect(page).toHaveURL(/\/flotte\/viano-vip-lounge$/);
});

test("l'accueil ne télécharge aucun modèle 3D", async ({ page }) => {
  const glb: string[] = [];
  page.on("request", (r) => { if (r.url().endsWith(".glb")) glb.push(r.url()); });
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  expect(glb).toEqual([]);
});
