import { test, expect } from "@playwright/test";

test.describe("visualiseur", () => {
  test.skip(({ isMobile }) => isMobile, "vérifié sur desktop ; le mobile est couvert par le repli");

  test("desktop capable : canvas 3D sur la Viano", async ({ page }) => {
    await page.goto("/flotte/viano-vip-lounge");
    await expect(page.getByTestId("viewer-3d")).toBeVisible();
  });

  test("réduction des animations : repli image", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/flotte/viano-vip-lounge");
    await expect(page.getByTestId("viewer-fallback")).toBeVisible();
    await expect(page.getByTestId("viewer-3d")).toHaveCount(0);
  });

  test("véhicule sans modèle : repli image sans erreur console", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    await page.goto("/flotte/amg-g63");
    await expect(page.getByTestId("viewer-fallback")).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("un point d'intérêt ouvre son détail", async ({ page }) => {
    await page.goto("/flotte/viano-vip-lounge");
    await page.getByTestId("hotspot").first().click({ timeout: 30_000 });
    await expect(page.getByTestId("hotspot-detail")).toBeVisible();
  });
});
