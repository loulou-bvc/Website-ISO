import { test, expect } from "@playwright/test";
import sharp from "sharp";
import { bookVianoEvening, fillCustomer, futureDate, openBooking } from "./helpers";

test("Viano, soirée 4 h avec champagne : 480 €, acompte 144 €, paiement de démo puis confirmée", async ({ page }, info) => {
  await bookVianoEvening(page, futureDate(info, 10));
  const summary = page.getByTestId("quote-summary");
  await expect(summary).toContainText("480 €");
  await expect(summary).toContainText("144 €");
  await page.getByRole("button", { name: "Payer l'acompte de 144 €" }).click();
  await expect(page).toHaveURL(/\/paiement-demo\/NX-/);
  await expect(page.getByText("Paiement de démonstration, aucun débit")).toBeVisible();
  await page.getByRole("button", { name: "Payer l'acompte (démo)" }).click();
  await expect(page).toHaveURL(/\/reservation\/NX-[A-Z2-9]{6}\?t=/);
  await expect(page.getByTestId("booking-status")).toHaveText("Confirmée");
});

test("Cullinan sans chauffeur : demande envoyée, aucun paiement", async ({ page }, info) => {
  await openBooking(page, "vehicule=rolls-royce-cullinan&mode=self");
  await page.getByLabel("Début").fill(futureDate(info, 12));
  await page.getByLabel("Retour").fill(futureDate(info, 14));
  await page.getByRole("button", { name: "Continuer" }).click();
  await fillCustomer(page);
  await expect(page.getByTestId("quote-summary")).toContainText("Sur demande");
  await page.getByRole("button", { name: "Envoyer la demande" }).click();
  await expect(page).toHaveURL(/\/reservation\/NX-/);
  await expect(page.getByTestId("booking-status")).toHaveText("Demande envoyée");
});

test("lien de suivi avec un jeton modifié : page introuvable", async ({ page }, info) => {
  await bookVianoEvening(page, futureDate(info, 16));
  await page.getByRole("button", { name: /Payer l'acompte de/ }).click();
  await expect(page).toHaveURL(/\/paiement-demo\/NX-/);
  const url = new URL(page.url());
  const reference = url.pathname.split("/").pop();
  await page.goto(`/reservation/${reference}?t=${url.searchParams.get("t")}x`);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(/introuvable/i);
});

test("créneau déjà pris : message clair, le client reste sur le formulaire", async ({ page }, info) => {
  const date = futureDate(info, 18);
  await bookVianoEvening(page, date);
  await page.getByRole("button", { name: /Payer l'acompte de/ }).click();
  await expect(page).toHaveURL(/\/paiement-demo\//);
  await bookVianoEvening(page, date, "22:00");
  await page.getByRole("button", { name: /Payer l'acompte de/ }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Ce créneau" })).toContainText("Ce créneau vient d'être réservé");
  await expect(page).toHaveURL(/\/reserver/);
});

const fakePdf = { name: "permis.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4 document factice de démonstration") };

test("G 63 sans chauffeur : documents envoyés, paiement de démo, confirmée", async ({ page }, info) => {
  await openBooking(page, "vehicule=amg-g63&mode=self");
  await page.getByLabel("Début").fill(futureDate(info, 20));
  await page.getByLabel("Retour").fill(futureDate(info, 22));
  await page.getByRole("button", { name: "Continuer" }).click();
  await fillCustomer(page);
  await page.getByLabel("Permis de conduire").setInputFiles(fakePdf);
  await page.getByLabel("Pièce d'identité").setInputFiles({ ...fakePdf, name: "identite.pdf" });
  await expect(page.getByTestId("quote-summary")).toContainText("Caution bloquée à la remise des clés");
  await page.getByRole("button", { name: /Payer l'acompte de/ }).click();
  await page.getByRole("button", { name: "Payer l'acompte (démo)" }).click();
  await expect(page.getByTestId("booking-status")).toHaveText("Confirmée");
});

test("G 63 sans documents : impossible de valider", async ({ page }, info) => {
  await openBooking(page, "vehicule=amg-g63&mode=self");
  await page.getByLabel("Début").fill(futureDate(info, 24));
  await page.getByLabel("Retour").fill(futureDate(info, 26));
  await page.getByRole("button", { name: "Continuer" }).click();
  await fillCustomer(page);
  await page.getByRole("button", { name: /Payer l'acompte de/ }).click();
  await expect(page).toHaveURL(/\/reserver/);
  expect(await page.getByLabel("Permis de conduire").evaluate((el: HTMLInputElement) => el.validity.valueMissing)).toBe(true);
});

test("après un retour en arrière, le prix et le bouton suivent les nouvelles options", async ({ page }, info) => {
  await bookVianoEvening(page, futureDate(info, 28));
  await expect(page.getByRole("button", { name: "Payer l'acompte de 144 €" })).toBeVisible();
  await page.getByRole("button", { name: "Retour" }).click();
  await page.getByRole("button", { name: "Retour" }).click();
  await page.getByLabel("Durée (heures)").fill("5");
  await page.getByRole("button", { name: "Continuer" }).click();
  await page.getByRole("button", { name: "Continuer" }).click();
  await expect(page.getByTestId("quote-summary")).toContainText("570 €");
  await expect(page.getByRole("button", { name: "Payer l'acompte de 171 €" })).toBeVisible();
});

test("changement d'étape : le titre de la nouvelle étape reçoit le focus et la position est annoncée", async ({ page }) => {
  await openBooking(page, "vehicule=viano-vip-lounge&mode=chauffeur");
  await expect(page.getByText("Étape 1 sur 3")).toBeAttached();
  await page.getByLabel("Soirée").check();
  await page.getByLabel("Date").fill(futureDate(test.info(), 30));
  await page.getByLabel("Heure de prise en charge").fill("21:00");
  await page.getByLabel("Adresse de départ").fill("Paris 16e");
  await page.getByLabel("Destination").fill("Paris 8e");
  await page.getByLabel("Passagers").fill("2");
  await page.getByRole("button", { name: "Continuer" }).click();
  await expect(page.getByText("Étape 2 sur 3")).toBeAttached();
  await expect(page.locator(":focus")).toHaveText("Composer votre soirée");
});

test("photo de téléphone trop lourde : compressée dans le navigateur, réservation acceptée", async ({ page }, info) => {
  // Photo de 3000 × 2200 px, plus lourde que la limite de 2 Mo par document.
  const photo = await sharp({ create: { width: 3000, height: 2200, channels: 3, background: { r: 200, g: 190, b: 170 }, noise: { type: "gaussian", mean: 128, sigma: 40 } } }).png().toBuffer();
  expect(photo.length).toBeGreaterThan(2 * 1024 * 1024);
  await openBooking(page, "vehicule=lamborghini-urus&mode=self");
  await page.getByLabel("Début").fill(futureDate(info, 32));
  await page.getByLabel("Retour").fill(futureDate(info, 33));
  await page.getByRole("button", { name: "Continuer" }).click();
  await fillCustomer(page);
  await page.getByLabel("Permis de conduire").setInputFiles({ name: "permis.png", mimeType: "image/png", buffer: photo });
  await page.getByLabel("Pièce d'identité").setInputFiles({ name: "identite.png", mimeType: "image/png", buffer: photo });
  await expect(page.getByText("permis.jpg")).toBeVisible();
  await expect(page.getByText("identite.jpg")).toBeVisible();
  await page.getByRole("button", { name: /Payer l'acompte de/ }).click();
  await expect(page).toHaveURL(/\/paiement-demo\//);
});
