// Database checks without a Supabase project: runs every migration in
// supabase/migrations inside PGlite (Postgres compiled to WebAssembly) with
// small stand-ins for Supabase's auth and storage schemas, then
//   1. runs supabase/tests/rls_check.sql (the same self-check you run in the
//      Supabase SQL editor), and
//   2. checks the ticket rules (#35) in more detail.
// Run: npm run test:db
import { PGlite } from "@electric-sql/pglite";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../supabase");

async function freshDb() {
  const db = new PGlite();
  await db.exec(`
    create role anon nologin; create role authenticated nologin;
    -- Supabase's server role (Edge Functions): bypasses row-level security
    create role service_role nologin bypassrls;
    create schema auth;
    create table auth.users (id uuid primary key, email text, phone text, aud text, role text,
                             raw_user_meta_data jsonb default '{}'::jsonb);
    -- like Supabase: the signed-in user's id comes from the request's JWT claims
    create function auth.uid() returns uuid language sql stable as $$
      select coalesce(nullif(current_setting('request.jwt.claim.sub', true), ''),
                      (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub'))::uuid $$;
    create schema storage;
    create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
    create table storage.objects (id uuid default gen_random_uuid(), bucket_id text, name text, owner uuid);
    alter table storage.objects enable row level security;
    create function storage.foldername(name text) returns text[] language sql as $$ select string_to_array(name, '/') $$;
    -- like Supabase: the API roles may use storage.objects; row-level security decides the rest
    grant all on storage.objects to anon, authenticated;
    grant usage on schema public, auth, storage to anon, authenticated, service_role;
    grant execute on function auth.uid() to anon, authenticated;
    -- Supabase grants table/function access to the API roles by default; row-level security decides the rest
    alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
    alter default privileges in schema public grant all on functions to anon, authenticated;
  `);
  const dir = path.join(root, "migrations");
  for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
    try {
      await db.exec(fs.readFileSync(path.join(dir, f), "utf8"));
    } catch (e) {
      throw new Error(`migration ${f} failed: ${e.message}`);
    }
  }
  return db;
}

let failed = 0;
const report = (ok, msg) => {
  console.log(`${ok ? "  OK  " : "  FAIL"} ${msg}`);
  if (!ok) failed++;
};

// 1. The security self-check script
{
  const db = await freshDb();
  try {
    const res = await db.exec(fs.readFileSync(path.join(root, "tests/rls_check.sql"), "utf8"));
    report(res.at(-1)?.rows?.[0]?.result === "All security checks passed", "supabase/tests/rls_check.sql");
  } catch (e) {
    report(false, `supabase/tests/rls_check.sql: ${e.message}`);
  }
}

// 2. Ticket rules in detail
{
  const db = await freshDb();
  const A = "00000000-0000-4000-8000-00000000000a", B = "00000000-0000-4000-8000-00000000000b", ADM = "00000000-0000-4000-8000-0000000000ad";
  for (const [id, email] of [[A, "a@x"], [B, "b@x"], [ADM, "admin@x"]]) await db.query("insert into auth.users (id, email) values ($1, $2)", [id, email]);
  await db.query("update public.profiles set role = 'admin' where id = $1", [ADM]);
  const analysis = async (owner) => (await db.query("insert into public.analyses (owner_id, points) values ($1, '{}') returning id", [owner])).rows[0].id;
  const anaA = await analysis(A), anaB = await analysis(B);

  /** run SQL as a signed-in user, or as an anonymous visitor when uid is null */
  async function as(uid, sql, params = []) {
    await db.exec(uid ? `set role authenticated; select set_config('request.jwt.claim.sub', '${uid}', false);`
                      : `set role anon; select set_config('request.jwt.claim.sub', '', false);`);
    try {
      return { rows: (await db.query(sql, params)).rows };
    } catch (e) {
      return { error: e.message, rows: [] };
    } finally {
      await db.exec("reset role;");
    }
  }
  const fails = async (uid, sql, params) => !!(await as(uid, sql, params)).error;
  const works = async (uid, sql, params) => !(await as(uid, sql, params)).error;

  const t1 = await as(A, "select public.create_ticket('wrong_score', 'Score looks too low', 'My cow is not that thin', $1) as id", [anaA]);
  report(!t1.error, `owner raises a ticket with their own analysis ${t1.error ?? ""}`);
  const tid = t1.rows[0]?.id;
  report(await fails(A, "select public.create_ticket('wrong_score', 'Not mine', 'x', $1)", [anaB]), "cannot attach someone else's analysis");
  report(await fails(A, "select public.create_ticket('nonsense', 'Bad category', 'x')"), "unknown category is refused");
  report(await fails(A, "select public.create_ticket('other', 'ab', 'x')"), "subject shorter than 3 characters is refused");
  report(await fails(A, "insert into public.tickets (category, subject, status) values ('other', 'Pre-answered', 'answered')"), "cannot create an already answered ticket");
  report(await fails(A, "insert into public.tickets (owner_id, category, subject) values ($1, 'other', 'For B')", [B]), "cannot create a ticket for someone else");

  const first = await as(A, "select from_staff, author_id from public.ticket_messages where ticket_id = $1", [tid]);
  report(first.rows.length === 1 && first.rows[0].from_staff === false && first.rows[0].author_id === A, "first message is saved as the owner's");
  await as(A, "insert into public.ticket_messages (ticket_id, body, from_staff, author_id) values ($1, 'I am staff', true, $2)", [tid, ADM]);
  const fake = await as(A, "select from_staff, author_id from public.ticket_messages where body = 'I am staff'");
  report(fake.rows[0]?.from_staff === false && fake.rows[0]?.author_id === A, "the database decides author and staff flag");

  report((await as(B, "select * from public.tickets")).rows.length === 0, "another user sees no tickets");
  report((await as(B, "select * from public.ticket_messages")).rows.length === 0, "another user sees no messages");
  report(await fails(B, "insert into public.ticket_messages (ticket_id, body) values ($1, 'hi')", [tid]), "another user cannot post on the ticket");
  report((await as(B, "update public.tickets set status = 'closed' where id = $1 returning id", [tid])).rows.length === 0, "another user cannot close the ticket");
  const anon = await as(null, "select * from public.tickets");
  report(!!anon.error || anon.rows.length === 0, "anonymous visitors see no tickets");

  report(await fails(A, "update public.tickets set status = 'answered' where id = $1", [tid]), "owner cannot mark it answered");
  report(await fails(A, "update public.tickets set subject = 'changed' where id = $1", [tid]), "owner cannot change the subject");
  report(await fails(A, "update public.tickets set sent_to_review_at = now() where id = $1", [tid]), "owner cannot set the review flag");
  report(await works(A, "update public.tickets set status = 'closed' where id = $1", [tid]), "owner can close");
  report(await fails(A, "insert into public.ticket_messages (ticket_id, body) values ($1, 'after close')", [tid]), "no messages on a closed ticket");
  report(await works(A, "update public.tickets set status = 'open' where id = $1", [tid]), "owner can reopen");

  report((await as(ADM, "select * from public.tickets")).rows.length === 1, "admin sees users' tickets");
  const reply = await as(ADM, "insert into public.ticket_messages (ticket_id, body) values ($1, 'We will check it') returning from_staff", [tid]);
  report(reply.rows[0]?.from_staff === true, `admin reply is marked as staff ${reply.error ?? ""}`);
  const after = await as(A, "select status, user_unread from public.tickets where id = $1", [tid]);
  report(after.rows[0]?.status === "answered" && after.rows[0]?.user_unread === true, "staff reply marks it answered and unread");
  report(await works(A, "update public.tickets set user_unread = false where id = $1", [tid]), "owner can mark it read");
  report(await fails(A, "update public.tickets set user_unread = true where id = $1", [tid]), "owner cannot mark it unread");
  await as(A, "insert into public.ticket_messages (ticket_id, body) values ($1, 'Thanks, still wrong')", [tid]);
  report((await as(A, "select status from public.tickets where id = $1", [tid])).rows[0]?.status === "open", "owner's reply opens it again");
  report((await as(A, "update public.ticket_messages set body = 'edited' where ticket_id = $1 returning id", [tid])).rows.length === 0, "messages cannot be edited");
  report((await as(A, "delete from public.ticket_messages where ticket_id = $1 returning id", [tid])).rows.length === 0, "messages cannot be deleted");

  // "Send to review queue" (#35 part 2): a ticket's analysis jumps ahead of less confident ones
  const consented = async (confidence) => (await db.query(
    `insert into public.analyses (owner_id, points, photo_consent, photos, bcs_confidence)
     values ($1, '{}', true, '{"side": "x/side.jpg"}', $2) returning id`, [A, confidence])).rows[0].id;
  const unsure = await consented(0.1), reported = await consented(0.9);
  const t2 = (await as(A, "select public.create_ticket('wrong_score', 'Reported result', 'please review', $1) as id", [reported])).rows[0]?.id;
  const firstInQueue = async () => (await as(ADM, "select id from public.review_queue(10)")).rows[0]?.id;
  report(await firstInQueue() === unsure, "before sending: least confident analysis is first in the queue");
  report(await works(ADM, "update public.tickets set sent_to_review_at = now() where id = $1", [t2]), "admin can send a ticket's analysis to review");
  report(await firstInQueue() === reported, "after sending: the reported analysis is first in the queue");
  report(await fails(A, "update public.tickets set sent_to_review_at = null where id = $1", [t2]), "owner cannot undo the review flag");
}

// 3. Phone notifications (#34 part 3)
{
  const db = await freshDb();
  const A = "00000000-0000-4000-8000-00000000001a", B = "00000000-0000-4000-8000-00000000001b", ADM = "00000000-0000-4000-8000-0000000001ad";
  for (const [id, email] of [[A, "a@x"], [B, "b@x"], [ADM, "admin@x"]]) await db.query("insert into auth.users (id, email) values ($1, $2)", [id, email]);
  await db.query("update public.profiles set role = 'admin' where id = $1", [ADM]);
  async function as(role, uid, sql, params = []) {
    await db.exec(`set role ${role}; select set_config('request.jwt.claim.sub', '${uid ?? ""}', false);`);
    try { return { rows: (await db.query(sql, params)).rows }; }
    catch (e) { return { error: e.message, rows: [] }; }
    finally { await db.exec("reset role;"); }
  }
  const sub = (owner, n) => db.query(
    "insert into public.push_subscriptions (owner_id, endpoint, p256dh, auth) values ($1, $2, 'k', 'a')", [owner, `https://push.example/${n}`]);

  // A: a reminder due now; B: a reminder due now but no subscription; A: one due tomorrow; A: one 2 days overdue
  const rem = async (owner, title, dueSql, alarm = 0) => (await db.query(
    `insert into public.reminders (owner_id, kind, title, due_at, alarm_minutes) values ($1, 'custom', $2, ${dueSql}, $3) returning id`, [owner, title, alarm])).rows[0].id;
  const dueNow = await rem(A, "due now", "now() - interval '1 minute'");
  await rem(B, "no subscription", "now() - interval '1 minute'");
  await rem(A, "tomorrow", "now() + interval '1 day'");
  await rem(A, "old", "now() - interval '2 days'");
  const alarmEarly = await rem(A, "alarm 2h early", "now() + interval '1 hour'", 120);
  await sub(A, 1);

  const due = async () => (await as("service_role", null, "select id, title from public.push_due_reminders()")).rows;
  const ids = (await due()).map((r) => r.id).sort();
  report(JSON.stringify(ids) === JSON.stringify([dueNow, alarmEarly].sort()), "server finds reminders whose alarm time has come (only for users with a subscription)");
  await db.query("update public.reminders set notified_due_at = due_at where id = $1", [dueNow]);
  report(!(await due()).some((r) => r.id === dueNow), "a reminder is notified once per due date");
  await db.query("update public.reminders set due_at = now() - interval '30 seconds' where id = $1", [dueNow]);
  report((await due()).some((r) => r.id === dueNow), "a new due date (repeating reminder) is notified again");

  for (const [role, uid, who] of [["authenticated", A, "signed-in users"], ["anon", null, "visitors"]]) {
    report(!!(await as(role, uid, "select * from public.push_due_reminders()")).error, `${who} cannot list due reminders`);
    report(!!(await as(role, uid, "select * from public.push_unread_replies()")).error, `${who} cannot list unread replies`);
  }

  // subscriptions are private
  report((await as("authenticated", B, "select * from public.push_subscriptions")).rows.length === 0, "users cannot see others' subscriptions");
  report(!!(await as("authenticated", B, "insert into public.push_subscriptions (owner_id, endpoint, p256dh, auth) values ($1, 'https://push.example/x', 'k', 'a')", [A])).error, "users cannot add a subscription for someone else");
  report(!!(await as("authenticated", A, "insert into public.push_subscriptions (endpoint, p256dh, auth) values ('http://insecure', 'k', 'a')")).error, "only https push endpoints are accepted");
  report(!(await as("authenticated", A, "insert into public.push_subscriptions (endpoint, p256dh, auth, lang) values ('https://push.example/2', 'k', 'a', 'hi')")).error, "users can add their own subscription");

  // a shared phone: B takes over the browser subscription A made
  await as("authenticated", A, "select public.save_push_subscription('https://push.example/shared', 'k1', 'a1', 'en')");
  const took = await as("authenticated", B, "select public.save_push_subscription('https://push.example/shared', 'k2', 'a2', 'hi')");
  const owner = (await db.query("select owner_id, lang from public.push_subscriptions where endpoint = 'https://push.example/shared'")).rows;
  report(!took.error && owner.length === 1 && owner[0].owner_id === B && owner[0].lang === "hi", "a shared device's subscription moves to the signed-in user");
  report(!!(await as("anon", null, "select public.save_push_subscription('https://push.example/anon', 'k', 'a')")).error, "visitors cannot save a subscription");

  // staff reply -> one notification
  const tid = (await as("authenticated", A, "select public.create_ticket('other', 'Push test', 'hello') as id")).rows[0].id;
  const replies = async () => (await as("service_role", null, "select id from public.push_unread_replies()")).rows.map((r) => r.id);
  report((await replies()).length === 0, "no notification before the team replies");
  await as("authenticated", ADM, "insert into public.ticket_messages (ticket_id, body) values ($1, 'reply')", [tid]);
  report(JSON.stringify(await replies()) === JSON.stringify([tid]), "a team reply is picked up for a notification");
  await db.query("update public.tickets set reply_notified_at = now() where id = $1", [tid]);
  report((await replies()).length === 0, "a reply is notified once");
}

// 4. Reminder history: complete, undo (#96)
{
  const db = await freshDb();
  const A = "00000000-0000-4000-8000-00000000001a", B = "00000000-0000-4000-8000-00000000001b";
  for (const [id, email] of [[A, "a@x"], [B, "b@x"]]) await db.query("insert into auth.users (id, email) values ($1, $2)", [id, email]);

  async function as(uid, sql, params = []) {
    await db.exec(uid ? `set role authenticated; select set_config('request.jwt.claim.sub', '${uid}', false);`
                      : `set role anon; select set_config('request.jwt.claim.sub', '', false);`);
    try {
      return { rows: (await db.query(sql, params)).rows };
    } catch (e) {
      return { error: e.message, rows: [] };
    } finally {
      await db.exec("reset role;");
    }
  }
  const reminder = async (repeat) => (await as(A,
    "insert into public.reminders (kind, title, due_at, repeat) values ('feeding', 'Feed', '2026-12-01T07:00:00Z', $1) returning id", [repeat])).rows[0].id;
  const row = async (id) => (await db.query("select due_at, done_at, last_done_at from public.reminders where id = $1", [id])).rows[0];
  const logs = async (uid) => (await as(uid, "select * from public.reminder_log order by done_at")).rows;

  // repeating reminder: moves to the next date and is logged
  const daily = await reminder("daily");
  report(!!(await as(A, "select public.complete_reminder($1, '2026-12-01T07:00:00Z')", [daily])).error, "the next date must be after the current one");
  report(!!(await as(B, "select public.complete_reminder($1, '2026-12-02T07:00:00Z')", [daily])).error, "cannot tick off someone else's reminder");
  report(!!(await as(null, "select public.complete_reminder($1, '2026-12-02T07:00:00Z')", [daily])).error, "visitors cannot tick off reminders");
  const done1 = await as(A, "select public.complete_reminder($1, '2026-12-02T07:00:00Z') as res", [daily]);
  const res1 = done1.rows[0]?.res;
  let r = await row(daily);
  report(!done1.error && res1?.log_id && new Date(r.due_at).toISOString() === "2026-12-02T07:00:00.000Z" && r.last_done_at && !r.done_at,
    `a repeating reminder moves to its next date ${done1.error ?? ""}`);
  let la = await logs(A);
  report(la.length === 1 && new Date(la[0].due_at).toISOString() === "2026-12-01T07:00:00.000Z" && la[0].title === "Feed", "the done occurrence is logged");
  report((await logs(B)).length === 0, "others cannot see the history");
  report(!!(await as(B, "select public.undo_reminder_done($1)", [res1.log_id])).error, "others cannot undo");

  const lastAfter1 = r.last_done_at;
  await new Promise((ok) => setTimeout(ok, 20)); // so the second tick has a later now()
  // a second tick, then undo: only the latest can be undone
  const res2 = (await as(A, "select public.complete_reminder($1, '2026-12-03T07:00:00Z') as res", [daily])).rows[0]?.res;
  report(!!(await as(A, "select public.undo_reminder_done($1)", [res1.log_id])).error, "only the latest tick can be undone");
  const undo2 = await as(A, "select public.undo_reminder_done($1)", [res2.log_id]);
  r = await row(daily);
  report(!undo2.error && new Date(r.due_at).toISOString() === "2026-12-02T07:00:00.000Z" && (await logs(A)).length === 1,
    `undo puts the reminder back and removes the log entry ${undo2.error ?? ""}`);
  report(new Date(r.last_done_at).getTime() === new Date(lastAfter1).getTime(), "undo restores the previous 'last done'");

  // one-off reminder: done, then undone
  const once = await reminder("none");
  const res3 = (await as(A, "select public.complete_reminder($1) as res", [once])).rows[0]?.res;
  report(!!(await row(once)).done_at && res3?.reminder?.done_at, "a one-off reminder is marked done");
  report(!!(await as(A, "select public.complete_reminder($1)", [once])).error, "a done reminder cannot be ticked again");
  await as(A, "select public.undo_reminder_done($1)", [res3.log_id]);
  report(!(await row(once)).done_at, "undo reopens a one-off reminder");

  // deleting a reminder keeps its history
  await as(A, "delete from public.reminders where id = $1", [daily]);
  la = await logs(A);
  report(la.length === 1 && la[0].reminder_id === null && la[0].title === "Feed", "history stays after the reminder is deleted");
  report(!!(await as(A, "select public.undo_reminder_done($1)", [la[0].id])).error, "a deleted reminder cannot be undone");
  report(!!(await as(B, "insert into public.reminder_log (owner_id, kind, title, due_at) values ($1, 'custom', 'x', now())", [A])).error,
    "users cannot write history for someone else");
}

// 5. Photos in help questions (#99)
{
  const db = await freshDb();
  const A = "00000000-0000-4000-8000-00000000002a", B = "00000000-0000-4000-8000-00000000002b", ADM = "00000000-0000-4000-8000-0000000002ad";
  for (const [id, email] of [[A, "a@x"], [B, "b@x"], [ADM, "admin@x"]]) await db.query("insert into auth.users (id, email) values ($1, $2)", [id, email]);
  await db.query("update public.profiles set role = 'admin' where id = $1", [ADM]);

  async function as(uid, sql, params = []) {
    await db.exec(uid ? `set role authenticated; select set_config('request.jwt.claim.sub', '${uid}', false);`
                      : `set role anon; select set_config('request.jwt.claim.sub', '', false);`);
    try {
      return { rows: (await db.query(sql, params)).rows };
    } catch (e) {
      return { error: e.message, rows: [] };
    } finally {
      await db.exec("reset role;");
    }
  }
  const up = "11111111-1111-4111-8111-111111111111";
  const photo = (owner, n = 0, ext = "jpg") => `${owner}/${up}/${n}.${ext}`;

  // storage rules
  const upA = await as(A, "insert into storage.objects (bucket_id, name) values ('ticket-photos', $1)", [photo(A)]);
  report(!upA.error, `owners upload into their own folder ${upA.error ?? ""}`);
  report(!!(await as(A, "insert into storage.objects (bucket_id, name) values ('ticket-photos', $1)", [photo(B)])).error, "owners cannot upload into someone else's folder");
  report((await as(B, "select name from storage.objects where bucket_id = 'ticket-photos'")).rows.length === 0, "others cannot see the photos");
  report((await as(ADM, "select name from storage.objects where bucket_id = 'ticket-photos'")).rows.length === 1, "the team can see the photos");
  report(!(await as(ADM, "insert into storage.objects (bucket_id, name) values ('ticket-photos', $1)", [photo(A, 1)])).error, "the team can upload into the owner's folder");
  report(!!(await as(null, "insert into storage.objects (bucket_id, name) values ('ticket-photos', $1)", [photo(A, 2)])).error, "visitors cannot upload");

  // messages with photos
  const t1 = await as(A, "select public.create_ticket('app_problem', 'Cannot save', 'see photo', null, $1) as id", [[photo(A), photo(A, 1, "png")]]);
  report(!t1.error, `a question can carry photos ${t1.error ?? ""}`);
  const tid = t1.rows[0]?.id;
  const first = (await as(A, "select attachments from public.ticket_messages where ticket_id = $1", [tid])).rows[0];
  report(first?.attachments?.length === 2, "the photos are saved with the message");
  report(!!(await as(A, "select public.create_ticket('other', 'Not mine', 'x', null, $1)", [[photo(B)]])).error, "cannot attach a photo from someone else's folder");
  report(!!(await as(A, "select public.create_ticket('other', 'Odd path', 'x', null, $1)", [[`${A}/../${B}/0.jpg`]])).error, "odd file paths are refused");
  report(!!(await as(A, "select public.create_ticket('other', 'Too many', 'x', null, $1)", [[0, 1, 2, 3].map((n) => photo(A, n))])).error, "at most 3 photos");
  report(!(await as(A, "insert into public.ticket_messages (ticket_id, body, attachments) values ($1, '', $2)", [tid, [photo(A, 2)]])).error, "a reply can be just a photo");
  report(!!(await as(A, "insert into public.ticket_messages (ticket_id, body) values ($1, '  ')", [tid])).error, "an empty reply without a photo is refused");
  report(!(await as(ADM, "insert into public.ticket_messages (ticket_id, body, attachments) values ($1, 'like this', $2)", [tid, [photo(A, 3)]])).error, "the team can reply with a photo in the owner's folder");
  report(!!(await as(ADM, "insert into public.ticket_messages (ticket_id, body, attachments) values ($1, 'x', $2)", [tid, [photo(ADM)]])).error, "the team's photos must be in the owner's folder too");
}

// 6. Profile details: username and address (#100)
{
  const db = await freshDb();
  const A = "00000000-0000-4000-8000-00000000003a", B = "00000000-0000-4000-8000-00000000003b";
  for (const [id, email] of [[A, "a@x"], [B, "b@x"]]) await db.query("insert into auth.users (id, email) values ($1, $2)", [id, email]);

  async function as(uid, sql, params = []) {
    await db.exec(`set role authenticated; select set_config('request.jwt.claim.sub', '${uid}', false);`);
    try {
      return { rows: (await db.query(sql, params)).rows };
    } catch (e) {
      return { error: e.message, rows: [] };
    } finally {
      await db.exec("reset role;");
    }
  }
  const set = (uid, cols, vals) => as(uid, `update public.profiles set ${cols} where id = '${uid}'`, vals);

  const ok = await set(A, "username = $1, village = $2, district = $3, state = $4, pin_code = $5", ["ram_farm1", "Rampur", "Hisar", "haryana", "125001"]);
  report(!ok.error, `users save their username and address ${ok.error ?? ""}`);
  report(!!(await set(B, "username = $1", ["ram_farm1"])).error, "a username can be used only once");
  report(!!(await set(B, "username = $1", ["Ram Farm"])).error, "usernames are lower-case letters, digits and _ only");
  report(!!(await set(B, "username = $1", ["ab"])).error, "usernames have at least 3 characters");
  report(!!(await set(B, "pin_code = $1", ["12345"])).error, "a PIN code has 6 digits");
  report(!!(await set(B, "pin_code = $1", ["012345"])).error, "a PIN code doesn't start with 0");
  report(!!(await set(B, "state = $1", ["atlantis"])).error, "only Indian states and union territories");
  report(!(await set(B, "state = $1", ["ladakh"])).error, "a union territory is accepted");
  await as(B, `update public.profiles set village = 'x' where id = '${A}'`);
  report((await db.query("select village from public.profiles where id = $1", [A])).rows[0].village === "Rampur", "users cannot change someone else's address");
  report(!!(await set(A, "role = 'admin'", [])).error, "users still cannot change their role");
}

// 7. Delete account with 30-day recovery (#102)
{
  const db = await freshDb();
  const A = "00000000-0000-4000-8000-00000000004a", B = "00000000-0000-4000-8000-00000000004b", R = "00000000-0000-4000-8000-00000000004c";
  for (const [id, email] of [[A, "a@x"], [B, "b@x"], [R, "r@x"]]) await db.query("insert into auth.users (id, email) values ($1, $2)", [id, email]);
  await db.query("update public.profiles set role = 'reviewer' where id = $1", [R]);

  /** run SQL as a role ("authenticated", "anon" or "service_role"), optionally as a user */
  async function as(role, uid, sql, params = []) {
    await db.exec(`set role ${role}; select set_config('request.jwt.claim.sub', '${uid ?? ""}', false);`);
    try {
      return { rows: (await db.query(sql, params)).rows };
    } catch (e) {
      return { error: e.message, rows: [] };
    } finally {
      await db.exec("reset role;");
    }
  }
  // each farmer: a consented analysis, a due reminder and a phone subscription
  for (const [uid, n] of [[A, "a"], [B, "b"]]) {
    await db.query("insert into public.analyses (owner_id, points, photo_consent, photos) values ($1, '{}', true, $2)", [uid, JSON.stringify({ side: `${uid}/x/side.jpg` })]);
    await db.query("insert into public.reminders (owner_id, kind, title, due_at) values ($1, 'custom', 'Due', now())", [uid]);
    await db.query("insert into public.push_subscriptions (owner_id, endpoint, p256dh, auth) values ($1, $2, 'k', 'a')", [uid, `https://push.example/${n}`]);
  }
  const queue = async () => (await as("authenticated", R, "select owner_id from public.review_queue(50)")).rows.map((r) => r.owner_id);
  const size = async () => Number((await as("authenticated", R, "select public.review_queue_size() as n")).rows[0]?.n);
  const pushOwners = async () => (await as("service_role", null, "select owner_id from public.push_due_reminders()")).rows.map((r) => r.owner_id);
  const pending = async (uid) => (await db.query("select deletion_requested_at from public.profiles where id = $1", [uid])).rows[0].deletion_requested_at;

  report((await queue()).length === 2 && (await pushOwners()).length === 2, "before: both farmers are in the queue and get notifications");
  report(!!(await as("authenticated", A, `update public.profiles set deletion_requested_at = now() where id = '${A}'`)).error, "users cannot set the deletion date directly");
  report(!!(await as("anon", null, "select public.request_account_deletion()")).error, "visitors cannot request a deletion");

  const req = await as("authenticated", A, "select public.request_account_deletion() as at");
  report(!req.error && !!(await pending(A)), `a user can ask to delete their account ${req.error ?? ""}`);
  const subsA = (await db.query("select count(*)::int as n from public.push_subscriptions where owner_id = $1", [A])).rows[0].n;
  report(subsA === 0, "their phones stop getting notifications");
  report(JSON.stringify(await queue()) === JSON.stringify([B]) && (await size()) === 1, "their photos leave the review queue");
  await db.query("insert into public.push_subscriptions (owner_id, endpoint, p256dh, auth) values ($1, 'https://push.example/a2', 'k', 'a')", [A]);
  report(JSON.stringify(await pushOwners()) === JSON.stringify([B]), "no reminders are sent to a paused account");
  report(!!(await as("authenticated", A, "select public.save_push_subscription('https://push.example/a3', 'k', 'a')")).error, "a paused account cannot turn notifications back on");
  const first = await pending(A);
  await as("authenticated", A, "select public.request_account_deletion()");
  report(new Date(await pending(A)).getTime() === new Date(first).getTime(), "asking again doesn't restart the 30 days");

  // purge list: only accounts paused for more than 30 days, only for the server
  await db.query("update public.profiles set deletion_requested_at = now() - interval '31 days' where id = $1", [A]);
  await as("authenticated", B, "select public.request_account_deletion()");
  const due = await as("service_role", null, "select id from public.accounts_due_for_purge()");
  report(JSON.stringify(due.rows.map((r) => r.id)) === JSON.stringify([A]), "only accounts paused for over 30 days are due for deletion");
  report(!!(await as("authenticated", A, "select * from public.accounts_due_for_purge()")).error, "users cannot list accounts due for deletion");

  // recovery
  await as("authenticated", B, "select public.cancel_account_deletion()");
  report(!(await pending(B)) && (await queue()).includes(B), "recovering brings the account back");

  // the purge deletes the user; every row goes with it
  await db.query("delete from auth.users where id = $1", [A]);
  const left = (await db.query(`select (select count(*) from public.profiles where id = $1) + (select count(*) from public.analyses where owner_id = $1)
    + (select count(*) from public.reminders where owner_id = $1) + (select count(*) from public.push_subscriptions where owner_id = $1) as n`, [A])).rows[0].n;
  report(Number(left) === 0, "deleting the user removes all their rows");
}

if (failed) {
  console.log(`${failed} database check(s) failed`);
  process.exit(1);
}
console.log("all database checks passed");
