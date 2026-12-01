"use client";

import { useEffect, useState } from "react";
import { BellIcon } from "@/components/icons";
import type { Dictionary } from "@/i18n";
import { disablePush, enablePush, isIosBrowserTab, pushState, type PushState } from "@/lib/push";

type T = Dictionary["push"];

/** Turn phone notifications on or off for this browser (signed-in users only). */
export function PushToggle({ lang, t }: { lang: string; t: T }) {
  const [state, setState] = useState<PushState | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    pushState().then((s) => { if (!cancelled) setState(s); }, () => { if (!cancelled) setState("off"); });
    return () => { cancelled = true; };
  }, []);

  if (state === null || state === "unconfigured") return null;

  async function change(on: boolean) {
    setBusy(true);
    setError(false);
    try {
      setState(on ? await enablePush(lang === "hi" ? "hi" : "en") : await disablePush());
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  const ios = state === "unsupported" && isIosBrowserTab();
  const text = state === "on" ? t.on : state === "denied" ? t.denied : state === "unsupported" ? (ios ? t.ios : t.unsupported) : t.off;

  return (
    <section className="flex flex-col gap-3 rounded-card bg-surface p-4 sm:flex-row sm:items-center sm:justify-between md:p-5" aria-label={t.title}>
      <div className="flex items-start gap-3">
        <BellIcon size={26} className={`mt-0.5 shrink-0 ${state === "on" ? "text-forest" : "text-muted"}`} />
        <div>
          <h2 className="text-[16px] font-bold">{t.title}</h2>
          <p className="text-[15px] text-muted">{text}</p>
          {error && <p role="alert" className="text-[15px] font-semibold text-thin">{t.error}</p>}
        </div>
      </div>
      {(state === "on" || state === "off") && (
        <button type="button" disabled={busy} onClick={() => change(state === "off")}
          className={`min-h-12 shrink-0 rounded-control px-5 font-bold disabled:opacity-60 ${
            state === "off" ? "bg-forest text-white hover:bg-forest-dark" : "border-2 border-line text-ink hover:border-forest"}`}>
          {busy ? t.working : state === "off" ? t.turnOn : t.turnOff}
        </button>
      )}
    </section>
  );
}
