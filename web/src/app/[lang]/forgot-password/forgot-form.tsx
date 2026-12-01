"use client";

import Link from "next/link";
import { useState } from "react";
import type { Dictionary } from "@/i18n";
import { getSupabase } from "@/lib/supabase";

type T = Dictionary["auth"];

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const authInput =
  "min-h-12 w-full rounded-control border-2 border-line bg-surface px-3 text-base text-ink focus:border-forest focus:outline-none";

export function ForgotForm({ lang, t }: { lang: string; t: T }) {
  const supabase = getSupabase();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  if (!supabase) return <p className="rounded-2xl bg-thin-soft p-4 text-thin">{t.notConfigured}</p>;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    const address = email.trim();
    if (!EMAIL_RE.test(address)) return setError(t.emailInvalid);
    setBusy(true);
    setError(null);
    const { error: err } = await supabase.auth.resetPasswordForEmail(address, {
      redirectTo: `${window.location.origin}/${lang}/reset-password`,
    });
    setBusy(false);
    // Say the same whether or not the address has an account, so nobody can probe for accounts.
    if (err && !/rate|limit/i.test(err.message)) return setError(t.errorGeneric);
    if (err) return setError(t.errorRate);
    setSentTo(address);
  }

  const back = (
    <Link href={`/${lang}/sign-in`} className="self-start font-bold text-forest">{t.backToSignIn}</Link>
  );

  if (sentTo) {
    return (
      <>
        <section className="flex flex-col gap-2 rounded-card bg-forest-soft p-5" role="status">
          <h2 className="text-lg font-extrabold text-forest-dark">{t.checkEmailTitle}</h2>
          <p className="text-base text-forest-dark">{t.linkSent.replace("{email}", sentTo)}</p>
        </section>
        {back}
      </>
    );
  }

  return (
    <>
      <form onSubmit={submit} noValidate className="flex flex-col gap-4 rounded-card bg-surface p-5">
        <label className="flex flex-col gap-1.5 text-[15px] font-bold">
          {t.email}
          <input className={authInput} type="email" inputMode="email" autoComplete="email" value={email}
            onChange={(e) => { setEmail(e.target.value); setError(null); }} required />
        </label>
        {error && <p role="alert" className="rounded-xl bg-thin-soft px-3 py-2 text-[15px] text-thin">{error}</p>}
        <button type="submit" disabled={busy || !email}
          className="min-h-14 rounded-control bg-forest text-lg font-bold text-white hover:bg-forest-dark disabled:opacity-60">
          {busy ? t.working : t.sendLink}
        </button>
      </form>
      {back}
    </>
  );
}
