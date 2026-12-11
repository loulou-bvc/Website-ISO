import { test, expect } from "@playwright/test";

test.describe("mobile en 3D", () => {
  test.skip(({ isMobile }) => !isMobile, "comportement tactile");

  test("le doigt fait défiler la page par-dessus la voiture 3D", async ({ page }) => {
    await page.goto("/flotte/maybach-classe-s");
    await expect(page.getByTestId("viewer-3d")).toBeVisible();
    const canvas = page.getByTestId("viewer-3d").locator("canvas");
    await expect(canvas).toHaveCount(1, { timeout: 20_000 });
    expect(await canvas.evaluate((c) => getComputedStyle(c).touchAction)).toBe("pan-y");
    // Vrais événements tactiles : le navigateur décide lui-même s'il fait défiler (selon touch-action).
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: 200, y: 600 }] });
    for (let i = 1; i <= 12; i++) {
      await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: 200, y: 600 - i * 33 }] });
      await page.waitForTimeout(16);
    }
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(100);
  });
});

test("modèle 3D impossible à charger : repli image, jamais d'écran d'erreur", async ({ page, isMobile }) => {
  test.skip(isMobile);
  await page.route("**/*.glb", (r) => r.abort());
  await page.goto("/flotte/viano-vip-lounge");
  await expect(page.getByTestId("viewer-fallback")).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText(/application error/i)).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Viano VIP Lounge/);
});

test("adresse inconnue : 404 du site, en français", async ({ page }) => {
  await page.goto("/une-page-qui-n-existe-pas");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(/introuvable/i);
  await expect(page.getByRole("link", { name: /voir la flotte/i })).toBeVisible();
});
