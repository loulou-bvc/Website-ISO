import { test, expect } from "@playwright/test";

test("la coquille affiche la marque et le bouton WhatsApp", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("banner")).toContainText("NOCTIS");
  const wa = page.getByRole("link", { name: /whatsapp/i });
  await expect(wa).toHaveAttribute("href", /^https:\/\/wa\.me\/\d+\?text=/);
});
