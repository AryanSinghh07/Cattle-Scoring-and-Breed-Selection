# Phone notifications (web push): setup

This guide sets up phone notifications for due reminders and for replies from
the support team (#34). How the pieces work:

1. On the Reminders or Account page, a signed-in user taps **Turn on**. The
   browser asks for permission and creates a *push subscription*, which is
   saved in `push_subscriptions` (only the owner can see it).
2. Every minute, **Supabase Cron** calls the **`send-push` Edge Function**.
3. The function asks the database what is due, using `push_due_reminders()`
   and `push_unread_replies()`. Only the server can call these two functions.
   It then sends the notifications with the web-push keys and records what it
   sent, so nothing is sent twice.

The function runs inside Supabase and uses the service-role key that Supabase
gives it automatically, so that key never leaves the project.

## Keys and secrets

You need three values:

- `VAPID_PUBLIC_KEY`
- `VAPID_PRIVATE_KEY`
- `CRON_SECRET`

The setup created them in **`supabase/functions/.env`**. That file is
git-ignored: never commit it or paste it into chat. To make new values instead:

```bash
npx web-push generate-vapid-keys
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Only the **public** key goes into the website, as
`NEXT_PUBLIC_VAPID_PUBLIC_KEY` in `web/.env.local` (already added there for
local testing). When the site is deployed (#39), set the same variable in the
hosting settings.

## One-time setup in the Supabase dashboard

### 1. Database

In **SQL Editor**, open **New query**, paste
`supabase/migrations/20261203000000_push.sql` and click **Run**. Then run
`supabase/tests/rls_check.sql`. The last result must be
**"All security checks passed"**.

### 2. Edge Function

1. Open **Edge Functions**, click **Deploy a new function**, choose **Via Editor**
   and name it **`send-push`**.
2. Create two files with the same contents as in the repository:
   - `index.ts` from `supabase/functions/send-push/index.ts`
   - `messages.ts` from `supabase/functions/send-push/messages.ts`

   If the editor allows only one file, paste the contents of `messages.ts` at
   the top of `index.ts` and delete the line
   `import { isGone, ... } from "./messages.ts";`.
3. Click **Deploy**.
4. In the function's **Details** (or settings), turn **off** "Verify JWT" /
   "Enforce JWT verification". The cron job doesn't send a user token;
   instead, the function accepts only requests that carry the
   `x-cron-secret` header.

### 3. Secrets

Open **Edge Functions**, then **Secrets**, and add three secrets with the
values from `supabase/functions/.env`:

| Name | Value |
|---|---|
| `VAPID_PUBLIC_KEY` | the public key |
| `VAPID_PRIVATE_KEY` | the private key |
| `CRON_SECRET` | the cron secret |

### 4. Run it every minute

1. Open **Integrations**, then **Cron**, and enable it. The job uses the
   **pg_net** extension to call the function; the SQL below turns it on
   (without it every run fails with `schema "net" does not exist`).
2. In **SQL Editor**, run the SQL below. Replace `<project-ref>` with your
   project's id (the part before `.supabase.co` in the project URL) and
   `<CRON_SECRET>` with the cron secret. The secret is kept in Supabase Vault,
   not in the job's text.

```sql
create extension if not exists pg_net with schema extensions;

select vault.create_secret('<CRON_SECRET>', 'push_cron_secret');

select cron.schedule(
  'send-push',
  '* * * * *',  -- every minute: a reminder arrives within about a minute (#115)
  $$
  select net.http_post(
    url := 'https://<project-ref>.supabase.co/functions/v1/send-push',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'push_cron_secret')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 30000
  );
  $$
);
```

To check that it's working:

```sql
select status, return_message, start_time
from cron.job_run_details
where jobid = (select jobid from cron.job where jobname = 'send-push')
order by start_time desc limit 5;
```

Every run should say `succeeded`. **`schema "net" does not exist`** means
`pg_net` is off: run `create extension if not exists pg_net with schema extensions;`
(#113).

- **Integrations → Cron → send-push** lists each run.
- **Edge Functions → send-push → Logs** shows a line like
  `{"reminders":0,"replies":0,"sent":0,...}` for each call.

To stop it: `select cron.unschedule('send-push');`

**Already set up with the old 5-minute schedule?** Change only the schedule:

```sql
select cron.alter_job((select jobid from cron.job where jobname = 'send-push'), schedule := '* * * * *');
```

Every minute is about 43,200 calls a month, inside the free plan's 500,000
Edge Function calls. Notifications are sent with **high urgency**, so Android
shows them at once even when the phone is idle.

## Try it

1. Sign in, open **Reminders** and tap **Turn on** under "Phone notifications".
   Allow notifications when the browser asks.
2. Add a reminder that is due in 2 minutes.
3. Within about a minute after it's due, a notification arrives. Tapping it
   opens the Reminders page.

Notes:

- **Android:** install the site with Chrome's "Add to Home screen"/"Install".
  Notifications then arrive even when the app is closed (the #34 acceptance
  test, done after launch #39).
- **iPhone/iPad (iOS 16.4+):** only works after **Share → Add to Home Screen**,
  opened from the Home Screen icon. The page explains this.
- **Signing out** removes the device, so the previous user's notifications stop
  on a shared phone.
- **Expired subscriptions** (when the push service answers 404/410) are
  deleted automatically.
