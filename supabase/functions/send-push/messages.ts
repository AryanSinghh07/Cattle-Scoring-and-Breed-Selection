// Notification texts for the send-push Edge Function (English and Hindi).
// Kept free of Deno/Node APIs so it can be unit-tested with Node.

export type Lang = "en" | "hi";
export type Payload = { title: string; body: string; url: string; tag: string };

export type DueReminder = { id: string; title: string; kind: string; animal_name: string | null };
export type UnreadReply = { id: string; subject: string };

const TEXT = {
  en: { reminder: "Reminder", open: "Tap to open your reminders.", reply: "New reply from the Gopalan AI team" },
  hi: { reminder: "रिमाइंडर", open: "अपने रिमाइंडर खोलने के लिए टैप करें।", reply: "गोपालन AI टीम का नया जवाब" },
} as const;

const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

export function reminderPayload(r: DueReminder, lang: Lang): Payload {
  const t = TEXT[lang] ?? TEXT.en;
  return {
    title: clip(`${t.reminder}: ${r.title}`, 80),
    body: r.animal_name ? clip(r.animal_name, 80) : t.open,
    url: `/${lang}/reminders`,
    tag: `reminder-${r.id}`, // a newer notification for the same reminder replaces the old one
  };
}

export function replyPayload(t: UnreadReply, lang: Lang): Payload {
  const x = TEXT[lang] ?? TEXT.en;
  return { title: x.reply, body: clip(t.subject, 120), url: `/${lang}/help/${t.id}`, tag: `ticket-${t.id}` };
}

/** Push services answer 404/410 when a subscription has expired or was removed: delete it. */
export const isGone = (statusCode: number | undefined) => statusCode === 404 || statusCode === 410;
