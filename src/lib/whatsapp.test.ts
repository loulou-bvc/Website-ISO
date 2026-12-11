import { buildWhatsAppUrl } from "./whatsapp";

test("garde uniquement les chiffres du numéro", () => {
  expect(buildWhatsAppUrl("+33 6 12-34-56-78", "Bonjour")).toBe("https://wa.me/33612345678?text=Bonjour");
});

test("encode accents et caractères spéciaux", () => {
  const url = buildWhatsAppUrl("33612345678", "Réservation Mercedes-Maybach Classe S, samedi 20h & retour");
  expect(url).toBe("https://wa.me/33612345678?text=R%C3%A9servation%20Mercedes-Maybach%20Classe%20S%2C%20samedi%2020h%20%26%20retour");
});
