"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Dictionary } from "@/i18n";
import { useSession } from "@/lib/session";
import { getSupabase } from "@/lib/supabase";
import { NewPasswordFields, checkNewPassword } from "../account/security";

type T = Dictionary["auth"];

export function ResetForm({ lang, t }: { lang: string; t: T }) {
  const supabase = getSupabase();
  const { session } = useSession();
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  // The link's token is read from the address when the page loads; give it a moment before saying it expired.
  const [waited, setWaited] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setWaited(true), 4000);
    return () => clearTimeout(timer);
  }, []);

  if (!supabase) return <p className="rounded-2xl bg-thin-soft p-4 text-thin">{t.notConfigured}</p>;

  if (done) {
    return (
      <section className="flex flex-col items-start gap-3 rounded-card bg-forest-soft p-5" role="status">
        <p className="text-lg font-extrabold text-forest-dark">{t.resetDone}</p>
        <Link href={`/${lang}`} className="flex min-h-12 items-center rounded-control bg-forest px-5 font-bold text-white no-underline">{t.continue}</Link>
      </section>
    );
  }

  if (!session) {
    if (session === undefined || !waited) return <p className="text-muted">{t.working}</p>;
    return (
      <section className="flex flex-col items-start gap-3 rounded-card bg-surface p-5">
        <p role="alert" className="text-[16px] font-semibold text-thin">{t.resetExpired}</p>
        <Link href={`/${lang}/forgot-password`} className="flex min-h-12 items-center rounded-control bg-forest px-5 font-bold text-white no-underline">{t.requestNew}</Link>
      </section>
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    const problem = checkNewPassword(password, repeat, t);
    if (problem) return setError(problem);
    setBusy(true);
    setError(null);
    const { error: err } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (err) return setError(/same|different/i.test(err.message) ? t.errorSamePassword : t.errorGeneric);
    setDone(true);
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4 rounded-card bg-surface p-5">
      <p className="text-[15px] text-muted">{t.resetFor.replace("{email}", session.user.email ?? "")}</p>
      <NewPasswordFields t={t} password={password} repeat={repeat}
        onPassword={(v) => { setPassword(v); setError(null); }} onRepeat={(v) => { setRepeat(v); setError(null); }} />
      {error && <p role="alert" className="rounded-xl bg-thin-soft px-3 py-2 text-[15px] text-thin">{error}</p>}
      <button type="submit" disabled={busy || !password}
        className="min-h-14 rounded-control bg-forest text-lg font-bold text-white hover:bg-forest-dark disabled:opacity-60">
        {busy ? t.working : t.savePassword}
      </button>
    </form>
  );
}
