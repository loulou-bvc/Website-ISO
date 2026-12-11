"use client";

import { useState } from "react";

const MAX_BYTES = 2 * 1024 * 1024;
const MAX_SIDE = 1600;

// Une photo de téléphone (3 à 8 Mo) est redimensionnée et convertie en JPEG avant l'envoi :
// le document reste lisible et deux fichiers tiennent sous la limite d'envoi de Vercel.
async function compressImage(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  for (const quality of [0.8, 0.65, 0.5]) {
    const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/jpeg", quality));
    if (blob && blob.size <= MAX_BYTES) return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" });
  }
  throw new Error("Image trop lourde");
}

export function DocumentUpload({ name, label }: { name: string; label: string }) {
  const [fileName, setFileName] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  const onChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.currentTarget;
    const file = input.files?.[0];
    setFileName(null);
    setStatus(null);
    if (!file) return;
    try {
      let ready = file;
      if (file.type.startsWith("image/") && (file.size > MAX_BYTES || file.type !== "image/jpeg")) {
        setStatus("Préparation de la photo…");
        // Tant que la photo est en préparation, le formulaire refuse l'envoi (sinon l'original partirait).
        input.setCustomValidity("Photo en cours de préparation, un instant.");
        ready = await compressImage(file);
      } else if (file.size > MAX_BYTES) {
        throw new Error("PDF trop lourd");
      }
      const transfer = new DataTransfer();
      transfer.items.add(ready);
      input.files = transfer.files;
      input.setCustomValidity("");
      setFileName(ready.name);
      setStatus(null);
    } catch {
      input.value = "";
      input.setCustomValidity("");
      setStatus("Fichier de plus de 2 Mo : envoyez plutôt une photo du document.");
    }
  };

  return (
    <label className={`flex cursor-pointer items-center justify-between gap-4 rounded-sm border px-4 py-4 transition ${fileName ? "border-champagne bg-champagne/10" : "border-dashed border-white/25"}`}>
      <span>
        <span className="block text-sm text-ivory">{label}</span>
        <span className="text-xs text-mist" aria-live="polite">{status ?? fileName ?? "Photo ou PDF"}</span>
      </span>
      <span className="text-xs uppercase tracking-[0.2em] text-champagne">{fileName ? "Changer" : "Ajouter"}</span>
      <input type="file" name={name} required accept="image/jpeg,image/png,application/pdf,image/heic" className="sr-only" onChange={onChange} />
    </label>
  );
}
