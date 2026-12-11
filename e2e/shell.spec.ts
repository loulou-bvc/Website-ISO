import { test, expect } from "@playwright/test";

test("la coquille affiche la marque et le bouton WhatsApp", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("banner")).toContainText("NOCTIS");
  const wa = page.getByRole("link", { name: /whatsapp/i });
  await expect(wa).toHaveAttribute("href", /^https:\/\/wa\.me\/\d+\?text=/);
});

test("l'en-tête reste lisible quand le contenu défile dessous", async ({ page }) => {
  await page.goto("/flotte");
  const filter = await page.getByRole("banner").evaluate((e) => getComputedStyle(e).backdropFilter);
  expect(filter).toContain("blur");
});
