# Deleting accounts (30-day recovery): setup

Users can delete their account in **Account → Delete my account** (#102).

1. They re-enter their password and type `DELETE`.
2. The database marks the account (`profiles.deletion_requested_at`) and removes
   all its phone subscriptions. The user is signed out.
3. For **30 days** the account is paused:
   - no notifications
   - its photos are not in the review queue
   - after signing in, the user sees only **Recover my account** or
     **Sign out**. Recover puts everything back.
4. After 30 days the **`purge-accounts` Edge Function** deletes the user's
   photos (buckets `animal-photos` and `ticket-photos`), then the user. Every
   row of theirs (profile, animals, analyses, feed plans, reminders, tickets…)
   goes with it through `on delete cascade`.

The function runs inside Supabase with the service-role key Supabase gives it.
That key never leaves Supabase.

## One-time setup in the Supabase dashboard

Do this after running the migration
`supabase/migrations/20261207000000_account_deletion.sql` in the SQL Editor.

### 1. Edge Function

1. Go to **Edge Functions → Deploy a new function → Via editor**.
2. Name it **`purge-accounts`**.
3. Create two files and paste their contents from this repository:
   - `index.ts` ← `supabase/functions/purge-accounts/index.ts`
   - `storage.ts` ← `supabase/functions/purge-accounts/storage.ts`
4. Click **Deploy**.
5. In the function's **Details**, turn **off** "Verify JWT" (Enforce JWT
   verification). The function checks the `x-cron-secret` header instead, like
   `send-push`.

It uses the **`CRON_SECRET`** secret that `send-push` already uses (Edge
Function secrets are shared by all functions), so there is no new secret.

### 2. Run it once a day

In **SQL Editor**, run the SQL below. Replace `<project-ref>` with the project
id (the part before `.supabase.co`). It reuses the Vault secret
`push_cron_secret` created for notifications (docs/push-setup.md).

```sql
create extension if not exists pg_net with schema extensions;  -- already on if notifications work

select cron.schedule(
  'purge-accounts',
  '30 21 * * *',  -- every day at 21:30 UTC (03:00 in India)
  $$
  select net.http_post(
    url := 'https://<project-ref>.supabase.co/functions/v1/purge-accounts',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'push_cron_secret')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000
  );
  $$
);
```

### Check it

```sql
select status, return_message, start_time
from cron.job_run_details
where jobid = (select jobid from cron.job where jobname = 'purge-accounts')
order by start_time desc limit 5;
```

Every run should say `succeeded`. **`schema "net" does not exist`** means
`pg_net` is off: run `create extension if not exists pg_net with schema extensions;`
(#113).

- **Integrations → Cron → purge-accounts** lists each run.
- **Edge Functions → purge-accounts → Logs** shows a line like
  `{"due":0,"deleted":0,"files":0,"failed":0}`. `due` stays 0 until someone's
  30 days are over.
- If an account can't be deleted (for example, Storage is briefly unavailable),
  it is logged and tried again the next day. The other accounts are still
  deleted.

To stop it: `select cron.unschedule('purge-accounts');`

## Deleting someone sooner (support request)

An admin can run this in the SQL Editor to make an account due at the next run:

```sql
update public.profiles set deletion_requested_at = now() - interval '31 days'
where id = '<user id>';
```
