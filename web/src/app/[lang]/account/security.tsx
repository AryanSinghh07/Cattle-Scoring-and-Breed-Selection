"use client";

import Link from "next/link";
import { useId, useState } from "react";
import type { Dictionary } from "@/i18n";
import { getSupabase } from "@/lib/supabase";
import { EMAIL_RE, authInput } from "../forgot-password/forgot-form";

type T = Dictionary["auth"];

export const PASSWORD_MIN = 8;
const label = "flex flex-col gap-1.5 text-[15px] font-bold";
const card = "flex flex-col gap-4 rounded-card bg-surface p-5";

/** A new password must be long enough and typed the same twice. */
export function checkNewPassword(password: string, repeat: string, t: T): string | null {
  if (password.length < PASSWORD_MIN) return t.errorWeak;
  if (password !== repeat) return t.errorMismatch;
  return null;
}

/** "New password" + "Repeat the new password", with show/hide. */
export function NewPasswordFields({ t, password, repeat, onPassword, onRepeat }: {
  t: T; password: string; repeat: string; onPassword: (v: string) => void; onRepeat: (v: string) => void;
}) {
  const [show, setShow] = useState(false);
  const id = useId();
  const type = show ? "text" : "password";
  return (
    <>
      {/* the label names only the field, not the Show button or the hint */}
      <div className={label}>
        <label htmlFor={`${id}-new`}>{t.newPassword}</label>
        <span className="flex gap-2">
          <input id={`${id}-new`} className={authInput} type={type} autoComplete="new-password" value={password} minLength={PASSWORD_MIN}
            onChange={(e) => onPassword(e.target.value)} aria-describedby={`${id}-hint`} />
          <button type="button" onClick={() => setShow((s) => !s)} aria-pressed={show}
            className="min-h-12 shrink-0 rounded-control border-2 border-line px-3 text-[15px] font-semibold">{show ? t.hide : t.show}</button>
        </span>
        <span id={`${id}-hint`} className="text-sm font-normal text-muted">{t.passwordHint}</span>
      </div>
      <label className={label}>
        {t.repeatPassword}
        <input className={authInput} type={type} autoComplete="new-password" value={repeat} onChange={(e) => onRepeat(e.target.value)} />
      </label>
    </>
  );
}

/** Change password (after checking the current one) and change email (confirmed by link) (#101). */
export function SecuritySettings({ lang, t, email }: { lang: string; t: T; email: string }) {
  return (
    <section className={card} aria-labelledby="security-title">
      <h2 id="security-title" className="text-lg font-extrabold">{t.security}</h2>
      <ChangePassword lang={lang} t={t} email={email} />
      <hr className="border-line" />
      <ChangeEmail lang={lang} t={t} email={email} />
    </section>
  );
}

function ChangePassword({ lang, t, email }: { lang: string; t: T; email: string }) {
  const supabase = getSupabase();
  const [current, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [state, setState] = useState<{ kind: "idle" | "busy" | "done" } | { kind: "error"; text: string }>({ kind: "idle" });
  const clear = () => setState({ kind: "idle" });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    if (!current) return setState({ kind: "error", text: t.errorCurrent });
    const problem = checkNewPassword(password, repeat, t);
    if (problem) return setState({ kind: "error", text: problem });
    setState({ kind: "busy" });
    // Check the current password first, so someone using an unlocked phone can't change it.
    const check = await supabase.auth.signInWithPassword({ email, password: current });
    if (check.error) return setState({ kind: "error", text: t.errorCurrent });
    const { error } = await supabase.auth.updateUser({ password });
    if (error) return setState({ kind: "error", text: /same|different/i.test(error.message) ? t.errorSamePassword : t.errorGeneric });
    setCurrent("");
    setPassword("");
    setRepeat("");
    setState({ kind: "done" });
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4" aria-labelledby="password-title">
      <h3 id="password-title" className="text-[16px] font-bold">{t.changePassword}</h3>
      <div className={label}>
        <label htmlFor="current-password">{t.currentPassword}</label>
        <input id="current-password" className={authInput} type="password" autoComplete="current-password" value={current}
          onChange={(e) => { setCurrent(e.target.value); clear(); }} />
        <Link href={`/${lang}/forgot-password`} className="self-start text-[14px] font-bold text-forest">{t.forgot}</Link>
      </div>
      <NewPasswordFields t={t} password={password} repeat={repeat}
        onPassword={(v) => { setPassword(v); clear(); }} onRepeat={(v) => { setRepeat(v); clear(); }} />
      {state.kind === "error" && <p role="alert" className="font-semibold text-thin">{state.text}</p>}
      {state.kind === "done" && <p role="status" className="font-semibold text-forest-dark">{t.passwordChanged}</p>}
      <button type="submit" disabled={state.kind === "busy"}
        className="min-h-12 rounded-control bg-forest text-base font-bold text-white disabled:opacity-60">
        {state.kind === "busy" ? t.working : t.changePassword}
      </button>
    </form>
  );
}

function ChangeEmail({ lang, t, email }: { lang: string; t: T; email: string }) {
  const supabase = getSupabase();
  const [next, setNext] = useState("");
  const [state, setState] = useState<{ kind: "idle" | "busy" } | { kind: "sent"; to: string } | { kind: "error"; text: string }>({ kind: "idle" });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    const address = next.trim().toLowerCase();
    if (!EMAIL_RE.test(address)) return setState({ kind: "error", text: t.emailInvalid });
    if (address === email.toLowerCase()) return setState({ kind: "error", text: t.emailSame });
    setState({ kind: "busy" });
    const { error } = await supabase.auth.updateUser({ email: address }, { emailRedirectTo: `${window.location.origin}/${lang}/account` });
    if (error) {
      const m = error.message.toLowerCase();
      return setState({ kind: "error", text: m.includes("already") || m.includes("registered") ? t.errorExists : /rate|limit/.test(m) ? t.errorRate : t.errorGeneric });
    }
    setNext("");
    setState({ kind: "sent", to: address });
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4" aria-labelledby="email-title">
      <h3 id="email-title" className="text-[16px] font-bold">{t.changeEmail}</h3>
      <label className={label}>
        {t.newEmail}
        <input className={authInput} type="email" inputMode="email" autoComplete="email" value={next}
          onChange={(e) => { setNext(e.target.value); setState({ kind: "idle" }); }} />
      </label>
      {state.kind === "error" && <p role="alert" className="font-semibold text-thin">{state.text}</p>}
      {state.kind === "sent" && (
        <p role="status" className="rounded-xl bg-forest-soft px-3 py-2 text-[15px] text-forest-dark">
          {t.emailSent.replace("{old}", email).replace("{new}", state.to)}
        </p>
      )}
      <button type="submit" disabled={state.kind === "busy" || !next.trim()}
        className="min-h-12 rounded-control border-2 border-forest bg-surface text-base font-bold text-forest-dark disabled:opacity-60">
        {state.kind === "busy" ? t.working : t.changeEmail}
      </button>
    </form>
  );
}
