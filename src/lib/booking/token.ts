import { timingSafeEqual } from "node:crypto";
import { hashToken } from "./repository";

/** Compare le jeton du lien privé à son empreinte stockée, à temps constant. */
export function verifyAccessToken(token: string | null | undefined, storedHash: string): boolean {
  if (!token || token.length > 200) return false;
  const a = Buffer.from(hashToken(token), "hex");
  const b = Buffer.from(storedHash, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}
