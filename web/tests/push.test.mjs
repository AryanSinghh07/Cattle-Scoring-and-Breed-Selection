// Checks the notification texts built by the send-push Edge Function.
// Run: npm run test:push
import assert from "node:assert/strict";
import { isGone, reminderPayload, replyPayload } from "../../supabase/functions/send-push/messages.ts";

const r = { id: "11111111-2222-3333-4444-555555555555", title: "Deworm Gauri", kind: "deworming", animal_name: "Gauri" };
assert.deepEqual(reminderPayload(r, "en"), { title: "Reminder: Deworm Gauri", body: "Gauri", url: "/en/reminders", tag: `reminder-${r.id}` });
assert.equal(reminderPayload({ ...r, animal_name: null }, "hi").body, "अपने रिमाइंडर खोलने के लिए टैप करें।");
assert.equal(reminderPayload(r, "hi").title, "रिमाइंडर: Deworm Gauri");
assert.ok(reminderPayload({ ...r, title: "x".repeat(200) }, "en").title.length <= 80, "long titles are shortened");

const t = { id: "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee", subject: "Score too low" };
assert.deepEqual(replyPayload(t, "en"), { title: "New reply from the Gopalan AI team", body: "Score too low", url: `/en/help/${t.id}`, tag: `ticket-${t.id}` });
assert.equal(replyPayload(t, "hi").url, `/hi/help/${t.id}`);

assert.equal(isGone(410), true);
assert.equal(isGone(404), true);
assert.equal(isGone(429), false);
assert.equal(isGone(undefined), false);
console.log("all push message checks passed");
