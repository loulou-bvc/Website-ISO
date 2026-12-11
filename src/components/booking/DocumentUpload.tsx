"use client";

import { useState } from "react";

export function DocumentUpload({ name, label }: { name: string; label: string }) {
  const [fileName, setFileName] = useState<string | null>(null);
  return (
    <label className={`flex cursor-pointer items-center justify-between gap-4 rounded-sm border px-4 py-4 transition ${fileName ? "border-champagne bg-champagne/10" : "border-dashed border-white/25"}`}>
      <span>
        <span className="block text-sm text-ivory">{label}</span>
        <span className="text-xs text-mist">{fileName ?? "Photo ou PDF"}</span>
      </span>
      <span className="text-xs uppercase tracking-[0.2em] text-champagne">{fileName ? "Changer" : "Ajouter"}</span>
      <input
        type="file"
        name={name}
        required
        accept="image/jpeg,image/png,application/pdf"
        className="sr-only"
        onChange={(e) => setFileName(e.target.files?.[0]?.name ?? null)}
      />
    </label>
  );
}
