# Database backup (encrypted)

The free Supabase plan has **no backups you can restore yourself**. The GitHub
workflow **Database backup** (`.github/workflows/db-backup.yml`, #123) makes
one:

- **Every Sunday night**, and whenever you click **Run workflow**.
- It copies all the app's data (schema `public`: animals, results, reminders,
  tickets and so on) and the user accounts (schema `auth`).
- The copy is **encrypted with your passphrase** before it leaves the runner.
  The repository is public, so it is never stored unencrypted.
- It is kept for **30 days** under the workflow run ("Artifacts").

**Not included:** the photos in Storage (`animal-photos`, `ticket-photos`).
They are files, not database rows. Download them from **Storage** in the
dashboard if you need a copy.

**Make a backup before any database change** (a new migration): run the
workflow, wait for the green tick, then run the migration.

## One-time setup

1. **Connection string.** In Supabase, click **Connect** (top bar) and choose
   **Session pooler**. Copy the URI. It looks like
   `postgresql://postgres.<project-ref>:[YOUR-PASSWORD]@aws-0-<region>.pooler.supabase.com:5432/postgres`.
   Put your **database password** in place of `[YOUR-PASSWORD]`. Forgot it?
   **Database → Settings → Reset database password** (the website doesn't use
   this password, so resetting it is safe).
   Use the *Session pooler*: GitHub's runners can't reach the *Direct
   connection*, which uses IPv6 only.
2. **Passphrase.** Make up a long passphrase (at least 16 characters, e.g. five
   random words). **Write it down somewhere safe**: without it a backup can't
   be opened, and nobody can recover it.
3. **GitHub secrets.** In the repository go to **Settings → Secrets and
   variables → Actions → New repository secret** and add:
   - `SUPABASE_DB_URL`: the connection string from step 1
   - `BACKUP_PASSPHRASE`: the passphrase from step 2

   Secrets are encrypted by GitHub and hidden in logs. Never put them in a
   file in the repository.

## Run a backup

**Actions → Database backup → Run workflow → Run workflow.** After about a
minute the run has a green tick and an artifact named
`gopalan-db-<date>.dump.gpg`.

## Open a backup

1. Open the run and download the artifact. GitHub gives you a `.zip`; unzip it.
2. Decrypt it in **Git Bash** (it includes `gpg`):

   ```bash
   gpg --output gopalan-db.dump --decrypt gopalan-db-<date>.dump.gpg
   ```

   It asks for the passphrase. `gopalan-db.dump` is the unencrypted copy: keep
   it private and delete it when you're done.

## Restore (only if something went wrong)

Restoring overwrites data, so **try it on a new, empty Supabase project
first**:

1. Create a new Supabase project and run every file in `supabase/migrations`
   in order (see `supabase/README.md`).
2. Restore the data with `pg_restore` (PostgreSQL 17 client tools) and that
   project's Session pooler string:

   ```bash
   pg_restore --data-only --no-owner --disable-triggers --schema=public \
     --dbname "postgresql://postgres.<new-ref>:<password>@aws-0-<region>.pooler.supabase.com:5432/postgres" \
     gopalan-db.dump
   ```

   Restoring user accounts (`auth`) into a project is more delicate. Ask for
   help before doing it on the live project.
3. Check the data, then decide whether to restore into the live project or to
   switch the website to the new one (Netlify environment variables).
