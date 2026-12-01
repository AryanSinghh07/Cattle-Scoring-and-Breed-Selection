// Supabase Edge Function: permanently delete accounts 30 days after their
// owners asked for it (#102).
//
// Supabase Cron calls it once a day (see docs/account-deletion.md). For each
// account paused for more than 30 days it removes the user's photos from
// Storage, then deletes the user; the database deletes every row of theirs
// through "on delete cascade". It runs inside Supabase, so the service-role key
// it uses (SUPABASE_SERVICE_ROLE_KEY, provided by Supabase) never leaves the
// project.
//
// Secrets (Edge Functions -> Secrets): CRON_SECRET, the same one send-push uses.

import { createClient } from "npm:@supabase/supabase-js@2.119.2";
import { PAGE, chunks, collectPaths } from "./storage.ts";

const BUCKETS = ["animal-photos", "ticket-photos"];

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
    const db = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } });
    const due = await db.rpc("accounts_due_for_purge");
    if (due.error) throw due.error;

    let deleted = 0, files = 0;
    const failed: string[] = [];
    for (const { id } of (due.data ?? []) as { id: string }[]) {
      try {
        for (const bucket of BUCKETS) {
          const store = db.storage.from(bucket);
          const paths = await collectPaths(async (folder, offset) => {
            const { data, error } = await store.list(folder, { limit: PAGE, offset });
            if (error) throw error;
            return data ?? [];
          }, id);
          for (const batch of chunks(paths)) {
            const { error } = await store.remove(batch);
            if (error) throw error;
          }
          files += paths.length;
        }
        // Photos are gone; now the user. Their rows go with it (on delete cascade).
        const { error } = await db.auth.admin.deleteUser(id);
        if (error) throw error;
        deleted++;
      } catch (e) {
        // Leave this account for tomorrow's run; carry on with the others.
        console.error(`purge ${id} failed:`, e);
        failed.push(id);
      }
    }

    const summary = { due: due.data?.length ?? 0, deleted, files, failed: failed.length };
    console.log(JSON.stringify(summary));
    return Response.json(summary, { status: failed.length ? 500 : 200 });
  } catch (e) {
    console.error(e);
    return Response.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
});
