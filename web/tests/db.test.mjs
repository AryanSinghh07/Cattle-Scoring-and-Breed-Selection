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
    grant usage on schema public, auth, storage to anon, authenticated;
    grant execute on function auth.uid() to anon, authenticated;
    -- Supabase grants table/function access to the API roles by default; row-level security decides the rest
    alter default privileges in schema public grant all on tables to anon, authenticated;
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

if (failed) {
  console.log(`${failed} database check(s) failed`);
  process.exit(1);
}
console.log("all database checks passed");
