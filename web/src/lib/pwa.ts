"use client";

import { useSyncExternalStore } from "react";

/**
 * Installing the website as an app (#111). Chrome and Edge fire
 * `beforeinstallprompt` once, early; it is kept here so an "Install app"
 * button anywhere on the site can open the browser's own install dialog.
 */
type InstallPrompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

export type InstallState = "installed" | "prompt" | "ios" | "menu" | "unknown";

let deferred: InstallPrompt | null = null;
let installed = false;
const listeners = new Set<() => void>();
const changed = () => listeners.forEach((l) => l());

/** Call once, as early as possible (done by <PwaSetup /> in the layout). */
export function startPwa() {
  if (typeof window === "undefined" || (window as { __gopalanPwa?: boolean }).__gopalanPwa) return;
  (window as { __gopalanPwa?: boolean }).__gopalanPwa = true;
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault(); // show our own button instead of the browser's mini bar
    deferred = e as InstallPrompt;
    changed();
  });
  window.addEventListener("appinstalled", () => {
    installed = true;
    deferred = null;
    changed();
  });
  // The service worker (notifications, and what makes Chrome offer "Install app") runs on every page.
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => undefined);
}

const standalone = () =>
  window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;

function current(): InstallState {
  if (installed || standalone()) return "installed";
  if (deferred) return "prompt";
  if (/iPhone|iPad|iPod/.test(navigator.userAgent)) return "ios";
  return "menu";
}

export function useInstallState(): InstallState {
  return useSyncExternalStore(
    (l) => { listeners.add(l); return () => listeners.delete(l); },
    current,
    () => "unknown",
  );
}

/** Open the browser's install dialog; true when the user accepted. */
export async function promptInstall(): Promise<boolean> {
  const e = deferred;
  if (!e) return false;
  deferred = null; // a prompt can be used only once
  await e.prompt();
  const { outcome } = await e.userChoice;
  if (outcome === "accepted") installed = true;
  changed();
  return outcome === "accepted";
}
