import { test, expect } from "@playwright/test";

test.describe("visualiseur", () => {
  test.skip(({ isMobile }) => isMobile, "vérifié sur desktop ; le mobile est couvert par le repli");

  test("desktop capable : canvas 3D sur la Viano", async ({ page }) => {
    await page.goto("/flotte/viano-vip-lounge");
    await expect(page.getByTestId("viewer-3d")).toBeVisible();
  });

  test("réduction des animations : 3D conservée, sans rotation automatique", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/flotte/viano-vip-lounge");
    await expect(page.getByTestId("viewer-3d")).toBeVisible();
    await expect(page.getByTestId("viewer-3d")).toHaveAttribute("data-spinning", "false");
  });

  test("les angles de vue sont cliquables au-dessus de la barre de réservation", async ({ page }) => {
    await page.goto("/flotte/viano-vip-lounge");
    const face = page.getByRole("button", { name: "Vue de face" });
    await face.click();
    await expect(face).toHaveAttribute("aria-pressed", "true");
  });

  test("affiche visible dans le visualiseur pendant le chargement du modèle", async ({ page }) => {
    await page.route("**/*.glb", async (r) => { await new Promise((ok) => setTimeout(ok, 4000)); await r.continue(); });
    await page.goto("/flotte/viano-vip-lounge");
    await expect(page.getByTestId("viewer-3d").getByTestId("viewer-poster")).toBeVisible();
  });

  test("Échap ferme le détail d'un point d'intérêt", async ({ page }) => {
    await page.goto("/flotte/viano-vip-lounge");
    // La voiture tourne 8 s puis revient de face : on attend qu'elle soit immobile, comme un vrai visiteur.
    await expect(page.getByTestId("viewer-3d")).toHaveAttribute("data-spinning", "false", { timeout: 30_000 });
    await page.getByTestId("hotspot").first().click({ timeout: 30_000 });
    await expect(page.getByTestId("hotspot-detail")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("hotspot-detail")).toHaveCount(0);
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
    // La voiture tourne 8 s puis revient de face : on attend qu'elle soit immobile, comme un vrai visiteur.
    await expect(page.getByTestId("viewer-3d")).toHaveAttribute("data-spinning", "false", { timeout: 30_000 });
    await page.getByTestId("hotspot").first().click({ timeout: 30_000 });
    await expect(page.getByTestId("hotspot-detail")).toBeVisible();
  });
});

test("mobile, sans modèle : les points du carrousel sont cliquables au-dessus de la barre", async ({ page }) => {
  await page.goto("/flotte/amg-g63");
  const second = page.getByRole("button", { name: "Photo 2" });
  await second.click();
  await expect(second).toHaveAttribute("aria-pressed", "true");
});
