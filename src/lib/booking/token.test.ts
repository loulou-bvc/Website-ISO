import { hashToken } from "./repository";
import { verifyAccessToken } from "./token";

const token = "x".repeat(43);
const hash = hashToken(token);

test("jeton correct accepté", () => expect(verifyAccessToken(token, hash)).toBe(true));
test("jeton modifié refusé", () => expect(verifyAccessToken(`${token.slice(0, -1)}y`, hash)).toBe(false));
test("jeton absent ou de longueur différente refusé", () => {
  expect(verifyAccessToken(null, hash)).toBe(false);
  expect(verifyAccessToken("court", hash)).toBe(false);
  expect(verifyAccessToken("z".repeat(500), hash)).toBe(false);
});
