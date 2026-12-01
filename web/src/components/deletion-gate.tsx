"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { Dictionary } from "@/i18n";
import { cancelDeletion, deletionDate, deletionRequestedAt } from "@/lib/account";
import { useSession } from "@/lib/session";
import { getSupabase } from "@/lib/supabase";

type T = Dictionary["auth"];

/**
 * While an account waits to be deleted (#102), every page shows only
 * "Recover my account" or "Sign out" to its signed-in owner.
 */
export function DeletionGate({ lang, t, children }: { lang: string; t: T; children: React.ReactNode }) {
  const { session } = useSession();
  const router = useRouter();
  const userId = session?.user.id;
  const [pending, setPending] = useState<{ user: string; at: string | null } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    deletionRequestedAt(userId).then((at) => !cancelled && setPending({ user: userId, at }), () => undefined);
    return () => { cancelled = true; };
  }, [userId]);

  const at = userId && pending?.user === userId ? pending.at : null;
  if (!at) return <>{children}</>;

  const locale = lang === "hi" ? "hi-IN" : "en-IN";
  const date = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric" }).format(deletionDate(at));

  async function recover() {
    setBusy(true);
    setError(false);
    try {
      await cancelDeletion();
      setPending({ user: userId!, at: null });
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    await getSupabase()?.auth.signOut();
    router.replace(`/${lang}`);
  }

  return (
    <section role="alertdialog" aria-labelledby="gate-title" aria-describedby="gate-text"
      className="mx-auto flex w-full max-w-xl flex-col gap-4 rounded-card border-2 border-[#f4b9a0] bg-surface p-6 md:mt-6">
      <h1 id="gate-title" className="text-2xl font-extrabold">{t.pausedTitle}</h1>
      <p id="gate-text" className="text-[16px] leading-relaxed">{t.pausedText.replace("{date}", date)}</p>
      {error && <p role="alert" className="font-semibold text-thin">{t.errorGeneric}</p>}
      <button type="button" disabled={busy} onClick={recover}
        className="min-h-14 rounded-control bg-forest px-6 text-lg font-bold text-white hover:bg-forest-dark disabled:opacity-60">
        {busy ? t.working : t.recover}
      </button>
      <button type="button" disabled={busy} onClick={signOut}
        className="min-h-12 rounded-control border-2 border-line px-6 font-bold">{t.signOut}</button>
    </section>
  );
}
