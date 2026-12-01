"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Dictionary } from "@/i18n";
import { RECOVERY_DAYS, requestDeletion } from "@/lib/account";
import { getSupabase } from "@/lib/supabase";
import { authInput } from "../forgot-password/forgot-form";

type T = Dictionary["auth"];

/**
 * Danger zone: delete the account, recoverable for 30 days (#102).
 * `onLeaving` runs just before signing out, so the account page doesn't send the user to "sign in" itself.
 */
export function DeleteAccount({ lang, t, email, onLeaving }: { lang: string; t: T; email: string; onLeaving: () => void }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [word, setWord] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const days = String(RECOVERY_DAYS);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (word.trim().toUpperCase() !== t.deleteWord) return setError(t.deleteTypeWord.replace("{word}", t.deleteWord));
    if (!password) return setError(t.errorCurrent);
    setBusy(true);
    setError(null);
    try {
      const result = await requestDeletion(email, password);
      if (result === "wrong-password") {
        setBusy(false);
        return setError(t.errorCurrent);
      }
      onLeaving();
      await getSupabase()?.auth.signOut();
      router.replace(`/${lang}/sign-in?deleted=1`);
    } catch {
      setBusy(false);
      setError(t.errorGeneric);
    }
  }

  return (
    <section className="flex flex-col gap-3 rounded-card border-2 border-[#f4b9a0] bg-surface p-5" aria-labelledby="delete-title">
      <h2 id="delete-title" className="text-lg font-extrabold text-thin">{t.deleteTitle}</h2>
      <p className="text-[15px] leading-relaxed">{t.deleteIntro.replaceAll("{days}", days)}</p>
      {!open ? (
        <button type="button" onClick={() => setOpen(true)}
          className="min-h-12 self-start rounded-control border-2 border-thin px-5 font-bold text-thin hover:bg-thin-soft">{t.deleteStart}</button>
      ) : (
        <form onSubmit={submit} noValidate className="flex flex-col gap-4">
          <ul className="list-disc pl-5 text-[15px] leading-relaxed">
            <li>{t.deletePoint1}</li>
            <li>{t.deletePoint2.replaceAll("{days}", days)}</li>
            <li>{t.deletePoint3.replaceAll("{days}", days)}</li>
          </ul>
          <label className="flex flex-col gap-1.5 text-[15px] font-bold">
            {t.currentPassword}
            <input className={authInput} type="password" autoComplete="current-password" value={password}
              onChange={(e) => { setPassword(e.target.value); setError(null); }} />
          </label>
          <label className="flex flex-col gap-1.5 text-[15px] font-bold">
            {t.deleteTypeWord.replace("{word}", t.deleteWord)}
            <input className={authInput} value={word} autoCapitalize="characters" autoComplete="off" spellCheck={false}
              onChange={(e) => { setWord(e.target.value); setError(null); }} />
          </label>
          {error && <p role="alert" className="font-semibold text-thin">{error}</p>}
          <div className="flex flex-col gap-2 sm:flex-row">
            <button type="submit" disabled={busy}
              className="min-h-12 flex-1 rounded-control bg-thin px-5 font-bold text-white disabled:opacity-60">{busy ? t.working : t.deleteConfirm}</button>
            <button type="button" disabled={busy} onClick={() => { setOpen(false); setPassword(""); setWord(""); setError(null); }}
              className="min-h-12 flex-1 rounded-control border-2 border-line px-5 font-bold">{t.deleteCancel}</button>
          </div>
        </form>
      )}
    </section>
  );
}
