"use client";

import { useEffect } from "react";
import type { Dictionary } from "@/i18n";
import { promptInstall, startPwa, useInstallState } from "@/lib/pwa";

type T = Dictionary["install"];

/** Mounted once in the layout: listens for the browser's install offer and registers the service worker. */
export function PwaSetup() {
  useEffect(() => startPwa(), []);
  return null;
}

/**
 * "Install app" (#111): opens the browser's install dialog where there is one;
 * otherwise explains how (iPhone: Share → Add to Home Screen; Chrome: ⋮ menu),
 * and that Chrome's download arrow only saves a copy of the page.
 */
export function InstallApp({ t, compact = false }: { t: T; compact?: boolean }) {
  const state = useInstallState();
  if (state === "unknown" || (compact && state === "installed")) return null;

  const button = (
    <button type="button" onClick={() => promptInstall()}
      className="flex min-h-12 items-center justify-center gap-2 rounded-control bg-forest px-5 font-bold text-white hover:bg-forest-dark">
      <PhoneIcon /> {t.button}
    </button>
  );

  if (compact) {
    // home page: a single line under the hero buttons
    if (state === "prompt") {
      return <div className="flex flex-wrap items-center gap-3">{button}<span className="text-[14px] text-muted">{t.short}</span></div>;
    }
    // the menu tip is about phones; computers without an install dialog don't need it here
    if (state === "menu" && !window.matchMedia("(pointer: coarse)").matches) return null;
    return <p className="flex items-start gap-2 text-[14px] text-muted"><PhoneIcon />{state === "ios" ? t.ios : t.menu}</p>;
  }

  return (
    <section className="flex flex-col gap-3 rounded-card bg-surface p-5" aria-labelledby="install-title">
      <h2 id="install-title" className="flex items-center gap-2 text-lg font-extrabold"><PhoneIcon /> {t.title}</h2>
      {state === "installed" ? (
        <p role="status" className="text-[15px] font-semibold text-forest-dark">{t.installed}</p>
      ) : (
        <>
          <p className="text-[15px] text-muted">{t.text}</p>
          {state === "prompt" ? button : <p className="rounded-xl bg-ground px-4 py-3 text-[15px] leading-relaxed">{state === "ios" ? t.ios : t.menu}</p>}
        </>
      )}
    </section>
  );
}

function PhoneIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
      <rect x="6" y="2" width="12" height="20" rx="2.5" />
      <path d="M12 7v7m-3-3 3 3 3-3M10 18h4" />
    </svg>
  );
}
