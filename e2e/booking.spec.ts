import { test, expect } from "@playwright/test";
import { bookVianoEvening, fillCustomer, futureDate } from "./helpers";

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
  await page.goto("/reserver?vehicule=rolls-royce-cullinan&mode=self");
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
