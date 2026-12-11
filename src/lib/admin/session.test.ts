import { checkPassword, createSessionToken, verifySessionToken } from "./session";

const NOW = new Date("2027-03-01T09:00:00Z");

test("session valide pendant 12 h", () => {
  const token = createSessionToken("demo-admin", NOW);
  expect(verifySessionToken(token, "demo-admin", new Date(NOW.getTime() + 11 * 3600_000))).toBe(true);
  expect(verifySessionToken(token, "demo-admin", new Date(NOW.getTime() + 13 * 3600_000))).toBe(false);
});

test("jeton modifié ou signé avec un autre mot de passe refusé", () => {
  const token = createSessionToken("demo-admin", NOW);
  const [exp, sig] = token.split(".");
  expect(verifySessionToken(`${Number(exp) + 86400}.${sig}`, "demo-admin", NOW)).toBe(false);
  expect(verifySessionToken(token, "autre-mot-de-passe", NOW)).toBe(false);
  expect(verifySessionToken(undefined, "demo-admin", NOW)).toBe(false);
  expect(verifySessionToken("n'importe quoi", "demo-admin", NOW)).toBe(false);
});

test("mot de passe comparé à temps constant", () => {
  expect(checkPassword("demo-admin", "demo-admin")).toBe(true);
  expect(checkPassword("demo-admim", "demo-admin")).toBe(false);
  expect(checkPassword("", "demo-admin")).toBe(false);
});
