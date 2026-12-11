import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export const ADMIN_COOKIE = "noctis_admin";
export const SESSION_HOURS = 12;

// Clé dérivée du mot de passe : changer ADMIN_PASSWORD déconnecte toutes les sessions.
const key = (password: string) => createHash("sha256").update(`noctis-admin:${password}`).digest();
const sign = (payload: string, password: string) => createHmac("sha256", key(password)).update(payload).digest("base64url");

function safeEqual(a: string, b: string): boolean {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb) && a.length === b.length;
}

export function checkPassword(candidate: string, expected: string): boolean {
  return candidate.length > 0 && safeEqual(candidate, expected);
}

export function createSessionToken(password: string, now: Date): string {
  const exp = String(Math.floor(now.getTime() / 1000) + SESSION_HOURS * 3600);
  return `${exp}.${sign(exp, password)}`;
}

export function verifySessionToken(token: string | undefined, password: string, now: Date): boolean {
  if (!token) return false;
  const [exp, sig] = token.split(".");
  if (!exp || !sig || !/^\d+$/.test(exp)) return false;
  if (!safeEqual(sig, sign(exp, password))) return false;
  return Number(exp) * 1000 > now.getTime();
}
