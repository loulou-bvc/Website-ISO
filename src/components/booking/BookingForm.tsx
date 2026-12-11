"use client";

import { useActionState, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { Vehicle, VehicleMode } from "@/lib/vehicles/types";
import type { Extra, Service } from "@/lib/booking/catalog";
import { formatRate, modeLabels, rateFor, vehicleModes } from "@/lib/vehicles/format";
import { createBookingAction, previewQuoteAction, type QuotePreview } from "@/app/reserver/actions";
import { DocumentUpload } from "./DocumentUpload";

type Step = "details" | "options" | "contact";

const noopSubscribe = () => () => {};
const eur = (n: number) => `${n.toLocaleString("fr-FR")} €`;
const field = "w-full rounded-sm border border-white/15 bg-graphite px-4 py-3 text-ivory placeholder:text-mist/60 focus:border-champagne focus:outline-none";
const labelCls = "mb-2 block text-[11px] uppercase tracking-[0.2em] text-mist";

export function BookingForm({ vehicle, services, extras, initialMode }: { vehicle: Vehicle; services: Service[]; extras: Extra[]; initialMode: VehicleMode }) {
  const modes = vehicleModes(vehicle);
  const [mode, setMode] = useState<VehicleMode>(initialMode);
  const [step, setStep] = useState<Step>("details");
  const [chauffeur, setChauffeur] = useState({ serviceId: "", date: "", time: "", hours: "", pickup: "", dropoff: "", passengers: "" });
  const [self, setSelf] = useState({ startDate: "", endDate: "" });
  const [picked, setPicked] = useState<string[]>([]);
  const [customer, setCustomer] = useState({ firstName: "", lastName: "", email: "", phone: "" });
  const [preview, setPreview] = useState<QuotePreview | null>(null);
  const [state, formAction, pending] = useActionState(createBookingAction, null);
  const stepRef = useRef<HTMLDivElement>(null);
  // Vrai seulement une fois le formulaire hydraté (avant, une saisie pourrait être effacée par React).
  const hydrated = useSyncExternalStore(noopSubscribe, () => true, () => false);

  const steps: Step[] = mode === "chauffeur" ? ["details", "options", "contact"] : ["details", "contact"];
  const index = steps.indexOf(step);
  const service = services.find((s) => s.id === chauffeur.serviceId);

  const input = useMemo(
    () =>
      mode === "chauffeur"
        ? {
            vehicleSlug: vehicle.slug, mode, serviceId: chauffeur.serviceId, start: `${chauffeur.date}T${chauffeur.time}`,
            hours: chauffeur.hours, pickup: chauffeur.pickup, dropoff: chauffeur.dropoff, passengers: chauffeur.passengers,
            extras: picked.map((id) => ({ id, qty: 1 })),
          }
        : { vehicleSlug: vehicle.slug, mode, startDate: self.startDate, endDate: self.endDate },
    [mode, vehicle.slug, chauffeur, self, picked],
  );

  useEffect(() => {
    if (step !== "contact") return;
    let cancelled = false;
    previewQuoteAction(input).then((p) => !cancelled && setPreview(p));
    return () => {
      cancelled = true;
    };
  }, [input, step]);

  const goNext = () => {
    const invalid = Array.from(stepRef.current?.querySelectorAll<HTMLInputElement>("input, select") ?? []).find((el) => !el.checkValidity());
    if (invalid) {
      invalid.reportValidity();
      return;
    }
    setStep(steps[index + 1]);
  };

  const payable = preview?.ok && preview.payableOnline;
  const submitLabel = preview?.ok ? (payable && preview.depositEur !== null ? `Payer l'acompte de ${eur(preview.depositEur)}` : "Envoyer la demande") : "Confirmer";
  const today = new Date().toISOString().slice(0, 10);

  return (
    <form action={formAction} className="pb-40" encType="multipart/form-data" data-ready={hydrated}>
      <input type="hidden" name="payload" value={JSON.stringify({ ...input, customer })} />
      <ol className="mb-10 flex gap-2" aria-label="Étapes">
        {steps.map((s, i) => (
          <li key={s} aria-current={s === step ? "step" : undefined} className={`h-1 flex-1 rounded-full ${i <= index ? "bg-champagne" : "bg-white/10"}`} />
        ))}
      </ol>

      <div ref={stepRef} className="space-y-8">
        {step === "details" ? (
          <>
            {modes.length > 1 ? (
              <fieldset>
                <legend className={labelCls}>Formule</legend>
                <div className="grid grid-cols-2 gap-3">
                  {modes.map((m, i) => (
                    <button key={m} type="button" aria-pressed={m === mode} onClick={() => setMode(m)} className={`rounded-sm border px-4 py-4 text-left transition ${m === mode ? "border-champagne bg-champagne/10" : "border-white/15"}`}>
                      <span className="block text-sm text-ivory">{modeLabels(modes)[i]}</span>
                      <span className="text-xs text-mist">{formatRate(rateFor(vehicle, m)!)}</span>
                    </button>
                  ))}
                </div>
              </fieldset>
            ) : null}

            {mode === "chauffeur" ? (
              <>
                <fieldset>
                  <legend className={labelCls}>Prestation</legend>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {services.map((s) => (
                      <label key={s.id} className={`flex cursor-pointer items-center gap-3 rounded-sm border px-4 py-4 transition ${chauffeur.serviceId === s.id ? "border-champagne bg-champagne/10" : "border-white/15"}`}>
                        <input
                          type="radio" name="service" value={s.id} required className="h-4 w-4 accent-[#c9a96e]" checked={chauffeur.serviceId === s.id}
                          onChange={() => setChauffeur((c) => ({ ...c, serviceId: s.id, hours: c.hours && Number(c.hours) >= s.minHours ? c.hours : String(s.minHours) }))}
                        />
                        <span className="flex-1 text-sm text-ivory">{s.label}</span>
                        <span className="text-xs text-mist">{s.minHours} h min.</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
                <div className="grid grid-cols-2 gap-4">
                  <label><span className={labelCls}>Date</span><input className={field} type="date" required min={today} value={chauffeur.date} onChange={(e) => setChauffeur({ ...chauffeur, date: e.target.value })} /></label>
                  <label><span className={labelCls}>Heure de prise en charge</span><input className={field} type="time" required value={chauffeur.time} onChange={(e) => setChauffeur({ ...chauffeur, time: e.target.value })} /></label>
                  <label><span className={labelCls}>Durée (heures)</span><input className={field} type="number" inputMode="numeric" required min={service?.minHours ?? 1} max={24} value={chauffeur.hours} onChange={(e) => setChauffeur({ ...chauffeur, hours: e.target.value })} /></label>
                  <label><span className={labelCls}>Passagers</span><input className={field} type="number" inputMode="numeric" required min={1} max={vehicle.seats} value={chauffeur.passengers} onChange={(e) => setChauffeur({ ...chauffeur, passengers: e.target.value })} /></label>
                </div>
                <label className="block"><span className={labelCls}>Adresse de départ</span><input className={field} required minLength={3} autoComplete="street-address" value={chauffeur.pickup} onChange={(e) => setChauffeur({ ...chauffeur, pickup: e.target.value })} /></label>
                <label className="block"><span className={labelCls}>Destination</span><input className={field} required minLength={3} value={chauffeur.dropoff} onChange={(e) => setChauffeur({ ...chauffeur, dropoff: e.target.value })} /></label>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-4">
                <label><span className={labelCls}>Début</span><input className={field} type="date" required min={today} value={self.startDate} onChange={(e) => setSelf({ ...self, startDate: e.target.value })} /></label>
                <label><span className={labelCls}>Retour</span><input className={field} type="date" required min={self.startDate || today} value={self.endDate} onChange={(e) => setSelf({ ...self, endDate: e.target.value })} /></label>
                <p className="col-span-2 text-xs text-mist">Remise et retour des clés à 10 h.</p>
              </div>
            )}
          </>
        ) : null}

        {step === "options" ? (
          <fieldset>
            <legend className="mb-6 font-display text-3xl text-ivory">Composer votre soirée</legend>
            <div className="grid gap-3">
              {extras.map((x) => {
                const on = picked.includes(x.id);
                return (
                  <label key={x.id} className={`flex cursor-pointer items-center gap-4 rounded-sm border px-4 py-4 transition ${on ? "border-champagne bg-champagne/10" : "border-white/15"}`}>
                    <input type="checkbox" className="h-5 w-5 accent-[#c9a96e]" checked={on} onChange={() => setPicked((p) => (on ? p.filter((id) => id !== x.id) : [...p, x.id]))} aria-label={`${x.label} · ${x.priceEur ? eur(x.priceEur) : "offert"}`} />
                    <span className="flex-1"><span className="block text-sm text-ivory">{x.label}</span><span className="text-xs text-mist">{x.description}</span></span>
                    <span className="text-sm text-champagne-soft">{x.priceEur ? eur(x.priceEur) : "Offert"}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        ) : null}

        {step === "contact" ? (
          <>
            <div className="grid grid-cols-2 gap-4">
              <label><span className={labelCls}>Prénom</span><input className={field} required autoComplete="given-name" value={customer.firstName} onChange={(e) => setCustomer({ ...customer, firstName: e.target.value })} /></label>
              <label><span className={labelCls}>Nom</span><input className={field} required autoComplete="family-name" value={customer.lastName} onChange={(e) => setCustomer({ ...customer, lastName: e.target.value })} /></label>
            </div>
            <label className="block"><span className={labelCls}>E-mail</span><input className={field} type="email" required autoComplete="email" value={customer.email} onChange={(e) => setCustomer({ ...customer, email: e.target.value })} /></label>
            <label className="block"><span className={labelCls}>Téléphone</span><input className={field} type="tel" required autoComplete="tel" value={customer.phone} onChange={(e) => setCustomer({ ...customer, phone: e.target.value })} /></label>
            {mode === "self" && rateFor(vehicle, "self")?.unit === "jour" ? (
              <fieldset className="space-y-4">
                <legend className={labelCls}>Documents du conducteur</legend>
                <DocumentUpload name="permis" label="Permis de conduire" />
                <DocumentUpload name="identite" label="Pièce d'identité" />
                <p className="text-xs text-mist">JPEG, PNG ou PDF, 5 Mo maximum. Visibles uniquement par le loueur.</p>
              </fieldset>
            ) : null}

            <section data-testid="quote-summary" aria-live="polite" className="rounded-sm border border-white/10 bg-graphite p-6">
              <p className="mb-4 text-[11px] uppercase tracking-[0.3em] text-champagne">Récapitulatif</p>
              {!preview ? <p className="text-sm text-mist">Calcul du prix…</p> : null}
              {preview && !preview.ok ? <p role="status" className="text-sm text-champagne-soft">{preview.error}</p> : null}
              {preview?.ok && !preview.payableOnline ? (
                <p className="text-sm text-ivory">Sur demande : le loueur vous répond avec un devis personnalisé, sans engagement.</p>
              ) : null}
              {preview?.ok && preview.payableOnline ? (
                <dl className="space-y-2 text-sm">
                  {preview.lines.map((l) => (
                    <div key={l.label} className="flex justify-between gap-4"><dt className="text-mist">{l.label}</dt><dd className="text-ivory">{eur(l.amountEur)}</dd></div>
                  ))}
                  <div className="flex justify-between border-t border-white/10 pt-3"><dt className="text-ivory">Total</dt><dd className="font-display text-2xl text-ivory">{eur(preview.totalEur!)}</dd></div>
                  <div className="flex justify-between"><dt className="text-mist">Acompte à régler maintenant (30 %)</dt><dd className="text-champagne-soft">{eur(preview.depositEur!)}</dd></div>
                  {preview.depositHoldEur ? (
                    <div className="flex justify-between"><dt className="text-mist">Caution bloquée à la remise des clés</dt><dd className="text-ivory">{eur(preview.depositHoldEur)}</dd></div>
                  ) : null}
                </dl>
              ) : null}
            </section>
          </>
        ) : null}
      </div>

      {state?.error ? <p role="alert" className="mt-8 rounded-sm border border-champagne/40 bg-champagne/10 px-4 py-3 text-sm text-ivory">{state.error}</p> : null}

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-ink/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-3 px-5 py-4">
          {index > 0 ? (
            <button type="button" onClick={() => setStep(steps[index - 1])} className="rounded-full border border-white/20 px-6 py-3 text-xs uppercase tracking-[0.2em] text-ivory">Retour</button>
          ) : <span />}
          {step === "contact" ? (
            <button type="submit" disabled={pending || (preview !== null && !preview.ok)} className="rounded-full bg-champagne px-7 py-3 text-xs uppercase tracking-[0.2em] text-ink transition hover:bg-champagne-soft disabled:opacity-50">
              {pending ? "Un instant…" : submitLabel}
            </button>
          ) : (
            <button type="button" onClick={goNext} className="rounded-full bg-champagne px-7 py-3 text-xs uppercase tracking-[0.2em] text-ink transition hover:bg-champagne-soft">Continuer</button>
          )}
        </div>
      </div>
    </form>
  );
}
