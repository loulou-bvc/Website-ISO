"use client";

import { useActionState } from "react";
import { loginAction } from "../actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(loginAction, null);
  return (
    <form action={action} className="mt-10 space-y-6">
      <label className="block">
        <span className="mb-2 block text-[11px] uppercase tracking-[0.2em] text-mist">Mot de passe</span>
        <input name="password" type="password" required autoComplete="current-password" className="w-full rounded-sm border border-white/15 bg-graphite px-4 py-3 text-ivory focus:border-champagne focus:outline-none" />
      </label>
      {state?.error ? <p role="alert" className="text-sm text-champagne-soft">{state.error}</p> : null}
      <button type="submit" disabled={pending} className="w-full rounded-full bg-champagne px-8 py-4 text-xs uppercase tracking-[0.25em] text-ink disabled:opacity-50">
        Se connecter
      </button>
    </form>
  );
}
