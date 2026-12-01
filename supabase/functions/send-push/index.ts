// Supabase Edge Function: send phone notifications (web push) for due
// reminders and unread support replies (#34 part 3).
//
// Supabase Cron calls it every minute (see docs/push-setup.md). It runs
// inside Supabase, so the service-role key it uses (SUPABASE_SERVICE_ROLE_KEY,
// provided by Supabase) never leaves the project.
//
// Secrets (set in the dashboard: Edge Functions -> Secrets):
//   VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY  web push keys (docs/push-setup.md)
//   CRON_SECRET                          shared with the cron job; other callers get 401
//   VAPID_SUBJECT (optional)             contact URL for push services

import { createClient } from "npm:@supabase/supabase-js@2.119.2";
import webpush from "npm:web-push@3.6.7";
import { isGone, replyPayload, reminderPayload, type Lang, type Payload } from "./messages.ts";

type Sub = { id: string; owner_id: string; endpoint: string; p256dh: string; auth: string; lang: Lang };

const env = (name: string) => {
  const v = Deno.env.get(name);
  if (!v) throw new Error(`missing secret ${name}`);
  return v;
};

Deno.serve(async (req) => {
  if (req.headers.get("x-cron-secret") !== Deno.env.get("CRON_SECRET") || !Deno.env.get("CRON_SECRET")) {
    return new Response("unauthorized", { status: 401 });
  }
  try {
    webpush.setVapidDetails(
      Deno.env.get("VAPID_SUBJECT") ?? "https://github.com/AryanSinghh07/Cattle-Scoring-and-Breed-Selection",
      env("VAPID_PUBLIC_KEY"),
      env("VAPID_PRIVATE_KEY"),
    );
    const db = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } });

    const [due, replies] = await Promise.all([db.rpc("push_due_reminders"), db.rpc("push_unread_replies")]);
    if (due.error) throw due.error;
    if (replies.error) throw replies.error;
    const reminders = due.data ?? [];
    const tickets = replies.data ?? [];

    const owners = [...new Set([...reminders, ...tickets].map((x: { owner_id: string }) => x.owner_id))];
    const subsByOwner = new Map<string, Sub[]>();
    if (owners.length) {
      const subs = await db.from("push_subscriptions").select("id, owner_id, endpoint, p256dh, auth, lang").in("owner_id", owners);
      if (subs.error) throw subs.error;
      for (const s of (subs.data ?? []) as Sub[]) subsByOwner.set(s.owner_id, [...(subsByOwner.get(s.owner_id) ?? []), s]);
    }

    const gone = new Set<string>();
    const delivered = new Set<string>();
    let sent = 0, failed = 0;

    /** Send to every device of the owner; true when the item is done (delivered, or no devices left). */
    async function notify(owner: string, make: (lang: Lang) => Payload): Promise<boolean> {
      const subs = (subsByOwner.get(owner) ?? []).filter((s) => !gone.has(s.id));
      let anyDelivered = false, anyTransient = false;
      for (const s of subs) {
        const payload = make(s.lang);
        try {
          await webpush.sendNotification(
            { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
            JSON.stringify(payload),
            // "high" urgency: Android delivers it at once instead of holding it while the phone is idle (#115)
            { TTL: 60 * 60 * 12, urgency: "high", topic: payload.tag.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 32) },
          );
          anyDelivered = true;
          delivered.add(s.id);
          sent++;
        } catch (e) {
          const status = (e as { statusCode?: number }).statusCode;
          if (isGone(status)) gone.add(s.id);
          else { anyTransient = true; failed++; }
        }
      }
      return anyDelivered || !anyTransient; // retry next run only if every device failed temporarily
    }

    for (const r of reminders) {
      if (await notify(r.owner_id, (lang) => reminderPayload(r, lang))) {
        await db.from("reminders").update({ notified_due_at: r.due_at }).eq("id", r.id);
      }
    }
    for (const t of tickets) {
      if (await notify(t.owner_id, (lang) => replyPayload(t, lang))) {
        await db.from("tickets").update({ reply_notified_at: new Date().toISOString() }).eq("id", t.id);
      }
    }

    if (gone.size) await db.from("push_subscriptions").delete().in("id", [...gone]);
    if (delivered.size) await db.from("push_subscriptions").update({ last_ok_at: new Date().toISOString() }).in("id", [...delivered]);

    const summary = { reminders: reminders.length, replies: tickets.length, sent, failed, removed: gone.size };
    console.log(JSON.stringify(summary));
    return Response.json(summary);
  } catch (e) {
    console.error(e);
    return Response.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
});
