import { withTestDb } from "@/lib/db/test-db";
import { createVianoBooking } from "@/lib/payments/test-helpers";
import { MAX_DOCUMENT_BYTES, saveDocument, validateDocument } from "./store";

const pdf = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34]);
const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0]);
const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0]);

test("JPEG, PNG et PDF acceptés", () => {
  expect(validateDocument({ type: "application/pdf", bytes: pdf })).toBeNull();
  expect(validateDocument({ type: "image/png", bytes: png })).toBeNull();
  expect(validateDocument({ type: "image/jpeg", bytes: jpeg })).toBeNull();
});

test("type refusé, même avec une extension trompeuse", () => {
  expect(validateDocument({ type: "image/gif", bytes: new Uint8Array([0x47, 0x49, 0x46]) })).toMatch(/JPEG, PNG ou PDF/);
  expect(validateDocument({ type: "application/pdf", bytes: new Uint8Array([0x3c, 0x68, 0x74, 0x6d, 0x6c]) })).toMatch(/JPEG, PNG ou PDF/);
});

test("limite par fichier : 2 Mo (deux documents tiennent sous la limite de 4,5 Mo des fonctions Vercel)", () => {
  expect(MAX_DOCUMENT_BYTES).toBe(2 * 1024 * 1024);
});

test("fichier vide ou trop lourd refusé", () => {
  expect(validateDocument({ type: "application/pdf", bytes: new Uint8Array() })).toMatch(/vide/);
  const big = new Uint8Array(MAX_DOCUMENT_BYTES + 1);
  big.set(pdf);
  expect(validateDocument({ type: "application/pdf", bytes: big })).toMatch(/2 Mo/);
});

test("sauvegarde rattachée à la réservation", async () => {
  await withTestDb(async (sql) => {
    const { booking } = await createVianoBooking(sql);
    await saveDocument(sql, booking.id, "permis", { type: "application/pdf", bytes: pdf });
    const [row] = await sql`select kind, mime, size from documents where booking_id = ${booking.id}`;
    expect(row).toEqual({ kind: "permis", mime: "application/pdf", size: pdf.length });
  });
});

test("saveDocument refuse lui-même un fichier invalide", async () => {
  await withTestDb(async (sql) => {
    const { booking } = await createVianoBooking(sql);
    await expect(saveDocument(sql, booking.id, "permis", { type: "image/png", bytes: new Uint8Array([1, 2, 3]) })).rejects.toThrow(/JPEG, PNG ou PDF/);
  });
});
