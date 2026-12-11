import { expect, type Page, type TestInfo } from "@playwright/test";

/** Ouvre le formulaire de réservation et attend qu'il soit hydraté avant toute saisie. */
export async function openBooking(page: Page, query: string) {
  await page.goto(`/reserver?${query}`);
  await expect(page.locator('form[data-ready="true"]')).toHaveCount(1);
}

/** Date à J+n (AAAA-MM-JJ), décalée par projet pour que mobile et ordinateur ne réservent jamais le même créneau. */
export function futureDate(info: TestInfo, daysAhead: number): string {
  const offset = info.project.name === "mobile" ? 0 : 60;
  const d = new Date(Date.now() + (daysAhead + offset) * 86_400_000);
  return d.toISOString().slice(0, 10);
}

export async function fillCustomer(page: Page) {
  await page.getByLabel("Prénom").fill("Inès");
  await page.getByLabel("Nom", { exact: true }).fill("Martin");
  await page.getByLabel("E-mail").fill("ines@example.com");
  await page.getByLabel("Téléphone").fill("06 12 34 56 78");
}

export async function bookVianoEvening(page: Page, date: string, time = "21:00") {
  await openBooking(page, "vehicule=viano-vip-lounge&mode=chauffeur");
  await page.getByLabel("Soirée").check();
  await page.getByLabel("Date").fill(date);
  await page.getByLabel("Heure de prise en charge").fill(time);
  await page.getByLabel("Durée (heures)").fill("4");
  await page.getByLabel("Adresse de départ").fill("12 avenue Montaigne, Paris");
  await page.getByLabel("Destination").fill("Club, Paris 8e");
  await page.getByLabel("Passagers").fill("6");
  await page.getByRole("button", { name: "Continuer" }).click();
  await page.getByRole("checkbox", { name: /Champagne/ }).check();
  await page.getByRole("button", { name: "Continuer" }).click();
  await fillCustomer(page);
}
