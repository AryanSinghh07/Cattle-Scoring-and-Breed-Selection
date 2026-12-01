# Deploying the website (Netlify)

The website is the Next.js app in `web/`. Netlify builds it from
`netlify.toml` (base `web`, `npm run build`), using its Next.js runtime.
**Every pull request gets an HTTPS deploy preview**:
`https://deploy-preview-<PR number>--gopalanai.netlify.app`. Use that to test
on a phone before merging.

The other parts are already online:

- **API:** Modal, at `https://aryansinghh07--cattle-analysis-api-api.us-east.modal.run`
  (see `api/README.md`).
- **Database and sign-in:** Supabase.
- **Phone notifications:** the `send-push` Edge Function (`docs/push-setup.md`).

## 1. Netlify environment variables

In Netlify, go to **Site configuration → Environment variables → Add a
variable**. Set these for **all deploy contexts** (Production and Deploy
Previews). All of them are public values; they are sent to every browser
anyway. **Never** add a Supabase `sb_secret_…` / `service_role` key or the VAPID
**private** key here.

| Key | Value |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | `https://furmwwojvuljhgamiish.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | the `sb_publishable_…` key (same as in `web/.env.local`) |
| `NEXT_PUBLIC_API_URL` | `https://aryansinghh07--cattle-analysis-api-api.us-east.modal.run` |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | the web-push **public** key (same as in `web/.env.local`) |

These values are built into the site, so after changing one, redeploy:
**Deploys → Trigger deploy → Clear cache and deploy site**. For a deploy
preview, push a commit to the PR or click **Retry**.

## 2. Allow the website to call the API

The API only accepts requests from listed website addresses (CORS). Redeploy
Modal with the production site and the deploy preview you want to test:

```bash
# PowerShell
$env:ALLOWED_ORIGINS='["http://localhost:3000","https://gopalanai.netlify.app","https://deploy-preview-<N>--gopalanai.netlify.app"]'
ml/.venv/Scripts/modal.exe deploy api/modal_app.py
```

## 3. Supabase sign-in addresses

In Supabase, go to **Authentication → URL Configuration**:

- **Site URL:** `https://gopalanai.netlify.app`
- **Redirect URLs:** add `https://gopalanai.netlify.app/**` and
  `https://*--gopalanai.netlify.app/**` (deploy previews)

Confirmation and password emails then link back to the website.

## 4. After the launch PR is merged

1. In GitHub, go to **Settings → Secrets and variables → Actions →
   Variables** and add `SITE_URL` = `https://gopalanai.netlify.app` and
   `API_URL` = the Modal URL. This turns on the scheduled
   **Live site check** (#38).
2. Tag the last v1 commit as `v1.0.0`, and release `v3.0.0`.
3. On an Android phone, install the site (Chrome → Install app), turn on
   notifications and check that a reminder arrives with the app closed. This is
   the #34 acceptance test.
