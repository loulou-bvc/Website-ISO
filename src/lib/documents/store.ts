import type { Sql, TransactionSql } from "postgres";

export type DocumentKind = "permis" | "identite";
export type UploadedDocument = { type: string; bytes: Uint8Array };

// Deux documents par réservation : 2 Mo chacun restent sous la limite de 4,5 Mo des fonctions Vercel.
export const MAX_DOCUMENT_BYTES = 2 * 1024 * 1024;

const SIGNATURES: Record<string, number[]> = {
  "image/jpeg": [0xff, 0xd8, 0xff],
  "image/png": [0x89, 0x50, 0x4e, 0x47],
  "application/pdf": [0x25, 0x50, 0x44, 0x46],
};

/** Vérifie le type annoncé et le contenu réel du fichier (signature), et la taille. */
export function validateDocument(doc: UploadedDocument): string | null {
  if (doc.bytes.length === 0) return "Le fichier est vide.";
  if (doc.bytes.length > MAX_DOCUMENT_BYTES) return "Chaque fichier doit faire moins de 2 Mo.";
  const signature = SIGNATURES[doc.type];
  if (!signature || !signature.every((b, i) => doc.bytes[i] === b)) return "Formats acceptés : JPEG, PNG ou PDF.";
  return null;
}

/** Stockage en base pour la démo ; remplaçable par Supabase Storage (même signature). */
export async function saveDocument(sql: Sql | TransactionSql, bookingId: string, kind: DocumentKind, doc: UploadedDocument): Promise<void> {
  const problem = validateDocument(doc);
  if (problem) throw new Error(problem);
  await sql`insert into documents (booking_id, kind, mime, bytes, size)
    values (${bookingId}, ${kind}, ${doc.type}, ${Buffer.from(doc.bytes)}, ${doc.bytes.length})`;
}
