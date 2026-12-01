"use client";

import { getSupabase } from "./supabase";

/** Phone notifications (web push, #34 part 3). The sender is the send-push Supabase Edge Function. */

const PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

export type PushState = "unsupported" | "unconfigured" | "denied" | "off" | "on";

export const pushSupported = () =>
  typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

/** iPhones and iPads only allow web push for apps added to the Home Screen. */
export const isIosBrowserTab = () =>
  typeof navigator !== "undefined" && /iPhone|iPad|iPod/.test(navigator.userAgent) &&
  !window.matchMedia("(display-mode: standalone)").matches;

function keyBytes(base64url: string): Uint8Array<ArrayBuffer> {
  const pad = "=".repeat((4 - (base64url.length % 4)) % 4);
  const raw = atob((base64url + pad).replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

async function registration() {
  return navigator.serviceWorker.register("/sw.js");
}

async function currentSubscription(): Promise<PushSubscription | null> {
  const reg = await navigator.serviceWorker.getRegistration("/sw.js");
  return reg ? reg.pushManager.getSubscription() : null;
}

/** Notifications state for this browser and the signed-in user. */
export async function pushState(): Promise<PushState> {
  if (!pushSupported()) return "unsupported";
  if (!PUBLIC_KEY) return "unconfigured";
  if (Notification.permission === "denied") return "denied";
  const sub = await currentSubscription();
  if (!sub || Notification.permission !== "granted") return "off";
  // the browser is subscribed; make sure it's saved for this user (e.g. after a sign-in on a shared phone)
  await save(sub, document.documentElement.lang === "hi" ? "hi" : "en").catch(() => undefined);
  return "on";
}

async function save(sub: PushSubscription, lang: "en" | "hi") {
  const sb = getSupabase();
  if (!sb) throw new Error("not configured");
  const json = sub.toJSON();
  const { error } = await sb.rpc("save_push_subscription", {
    p_endpoint: sub.endpoint,
    p_p256dh: json.keys?.p256dh ?? "",
    p_auth: json.keys?.auth ?? "",
    p_lang: lang,
  });
  if (error) throw error;
}

/** Ask for permission, subscribe this browser and save it for the signed-in user. */
export async function enablePush(lang: "en" | "hi"): Promise<PushState> {
  if (!pushSupported()) return "unsupported";
  if (!PUBLIC_KEY) return "unconfigured";
  const permission = await Notification.requestPermission();
  if (permission !== "granted") return permission === "denied" ? "denied" : "off";
  const reg = await registration();
  await navigator.serviceWorker.ready;
  const sub = (await reg.pushManager.getSubscription()) ??
    (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(PUBLIC_KEY) }));
  await save(sub, lang);
  return "on";
}

/** Stop notifications on this browser (also used when signing out). */
export async function disablePush(): Promise<PushState> {
  if (!pushSupported()) return "unsupported";
  const sub = await currentSubscription();
  if (sub) {
    const sb = getSupabase();
    await sb?.from("push_subscriptions").delete().eq("endpoint", sub.endpoint);
    await sub.unsubscribe().catch(() => undefined);
  }
  return Notification.permission === "denied" ? "denied" : "off";
}
