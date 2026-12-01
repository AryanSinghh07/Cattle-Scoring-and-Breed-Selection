-- Gopalan AI: delete account with 30-day recovery (#102)
--
-- "Delete my account" marks the profile with deletion_requested_at. For 30
-- days the account is paused: notifications stop, its analyses leave the review
-- queue, and the app shows only "Recover my account". Signing in and choosing
-- Recover clears the mark. After 30 days the purge-accounts Edge Function
-- (service role, daily) deletes the user's photos and then the user; the
-- database removes all their rows through the existing "on delete cascade".
--
-- Run once after 20261206000000_profile_details.sql:
-- SQL Editor -> New query -> paste -> Run.

alter table public.profiles add column deletion_requested_at timestamptz;

comment on column public.profiles.deletion_requested_at is
  'Set by request_account_deletion(); the account is deleted 30 days later unless recovered. Not writable by users directly.';

-- Only the functions below change it (it is not in the users' column grant).

-- ---------------------------------------------------------------------------
-- Request / cancel (the signed-in user only)
-- ---------------------------------------------------------------------------

create or replace function public.request_account_deletion()
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_at timestamptz;
begin
  if auth.uid() is null then
    raise exception 'Sign in first' using errcode = 'insufficient_privilege';
  end if;
  update public.profiles
     set deletion_requested_at = coalesce(deletion_requested_at, now())
   where id = auth.uid()
  returning deletion_requested_at into v_at;
  -- no more notifications to any of the user's devices
  delete from public.push_subscriptions where owner_id = auth.uid();
  return v_at;
end;
$$;

create or replace function public.cancel_account_deletion()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Sign in first' using errcode = 'insufficient_privilege';
  end if;
  update public.profiles set deletion_requested_at = null where id = auth.uid();
end;
$$;

revoke all on function public.request_account_deletion() from public, anon;
revoke all on function public.cancel_account_deletion() from public, anon;
grant execute on function public.request_account_deletion() to authenticated;
grant execute on function public.cancel_account_deletion() to authenticated;

-- true when the user's account is waiting to be deleted
create or replace function public.deletion_pending(p_user uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.profiles p where p.id = p_user and p.deletion_requested_at is not null);
$$;

revoke all on function public.deletion_pending(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Paused accounts: no notifications, not in the review queue
-- (same functions as before, plus "not deletion_pending")
-- ---------------------------------------------------------------------------

create or replace function public.push_due_reminders(p_limit integer default 500)
returns table (id uuid, owner_id uuid, title text, kind text, due_at timestamptz, animal_name text)
language sql
stable
security definer
set search_path = ''
as $$
  select r.id, r.owner_id, r.title, r.kind, r.due_at, a.name
  from public.reminders r
  left join public.animals a on a.id = r.animal_id
  where r.done_at is null
    and r.due_at - make_interval(mins => r.alarm_minutes) <= now()
    and r.due_at > now() - interval '1 day'
    and r.notified_due_at is distinct from r.due_at
    and exists (select 1 from public.push_subscriptions s where s.owner_id = r.owner_id)
    and not public.deletion_pending(r.owner_id)
  order by r.due_at
  limit least(greatest(coalesce(p_limit, 500), 1), 2000);
$$;

create or replace function public.push_unread_replies(p_limit integer default 500)
returns table (id uuid, owner_id uuid, subject text, last_message_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select t.id, t.owner_id, t.subject, t.last_message_at
  from public.tickets t
  where t.user_unread
    and (t.reply_notified_at is null or t.reply_notified_at < t.last_message_at)
    and exists (select 1 from public.push_subscriptions s where s.owner_id = t.owner_id)
    and not public.deletion_pending(t.owner_id)
  order by t.last_message_at
  limit least(greatest(coalesce(p_limit, 500), 1), 2000);
$$;

create or replace function public.save_push_subscription(p_endpoint text, p_p256dh text, p_auth text, p_lang text default 'en')
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Sign in first' using errcode = 'insufficient_privilege';
  end if;
  if public.deletion_pending(auth.uid()) then
    raise exception 'This account is waiting to be deleted' using errcode = 'insufficient_privilege';
  end if;
  delete from public.push_subscriptions where endpoint = p_endpoint and owner_id <> auth.uid();
  insert into public.push_subscriptions (owner_id, endpoint, p256dh, auth, lang)
  values (auth.uid(), p_endpoint, p_p256dh, p_auth, coalesce(p_lang, 'en'))
  on conflict (endpoint) do update set p256dh = excluded.p256dh, auth = excluded.auth, lang = excluded.lang;
end;
$$;

create or replace function public.review_queue(p_limit integer default 20)
returns setof public.analyses
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_staff() then
    raise exception 'Only reviewers and admins can open the review queue'
      using errcode = 'insufficient_privilege';
  end if;

  return query
    select a.*
    from public.analyses a
    where a.photo_consent
      and not exists (select 1 from public.reviews r where r.analysis_id = a.id)
      and not public.deletion_pending(a.owner_id)
    order by
      exists (
        select 1 from public.tickets t
        where t.analysis_id = a.id and t.sent_to_review_at is not null
      ) desc,
      a.bcs_confidence asc nulls first,
      a.created_at asc
    limit least(greatest(coalesce(p_limit, 20), 1), 100);
end;
$$;

create or replace function public.review_queue_size()
returns bigint
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_staff() then
    raise exception 'Only reviewers and admins can open the review queue'
      using errcode = 'insufficient_privilege';
  end if;
  return (
    select count(*) from public.analyses a
    where a.photo_consent
      and not exists (select 1 from public.reviews r where r.analysis_id = a.id)
      and not public.deletion_pending(a.owner_id)
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- For the purge-accounts Edge Function only (service role)
-- ---------------------------------------------------------------------------

create or replace function public.accounts_due_for_purge(p_limit integer default 50)
returns table (id uuid, deletion_requested_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.deletion_requested_at
  from public.profiles p
  where p.deletion_requested_at < now() - interval '30 days'
  order by p.deletion_requested_at
  limit least(greatest(coalesce(p_limit, 50), 1), 500);
$$;

revoke all on function public.accounts_due_for_purge(integer) from public, anon, authenticated;
grant execute on function public.accounts_due_for_purge(integer) to service_role;
