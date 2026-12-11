import { test, expect } from "@playwright/test";

test("le filtre avec chauffeur garde 4 véhicules", async ({ page }) => {
  await page.goto("/flotte?mode=chauffeur");
  await expect(page.getByTestId("vehicle-card")).toHaveCount(4);
});

test("le filtre sans chauffeur garde 5 véhicules", async ({ page }) => {
  await page.goto("/flotte?mode=self");
  await expect(page.getByTestId("vehicle-card")).toHaveCount(5);
});

test("sans filtre, le catalogue montre les 7 véhicules", async ({ page }) => {
  await page.goto("/flotte");
  await expect(page.getByTestId("vehicle-card")).toHaveCount(7);
});
