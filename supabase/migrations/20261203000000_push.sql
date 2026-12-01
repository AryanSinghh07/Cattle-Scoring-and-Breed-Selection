-- Gopalan AI: phone notifications (web push) for reminders and support replies (#34 part 3)
--
-- Browsers that allow notifications save a push subscription here (owner
-- only). The send-push Edge Function (supabase/functions/send-push), run every
-- few minutes by Supabase Cron, reads what is due through the two functions
-- below, sends the notifications and records what it sent. Those functions are
-- for the server only (service_role); signed-in users and visitors can't call them.
--
-- Run once after 20261202000000_ticket_review_priority.sql:
-- SQL Editor -> New query -> paste -> Run. Then follow docs/push-setup.md.

-- ---------------------------------------------------------------------------
-- Subscriptions
-- ---------------------------------------------------------------------------

create table public.push_subscriptions (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  endpoint    text not null unique check (endpoint like 'https://%' and char_length(endpoint) <= 1000),
  p256dh      text not null check (char_length(p256dh) <= 200),
  auth        text not null check (char_length(auth) <= 100),
  lang        text not null default 'en' check (lang in ('en', 'hi')),
  created_at  timestamptz not null default now(),
  last_ok_at  timestamptz          -- last time a notification was delivered to it
);

comment on table public.push_subscriptions is 'Web push subscriptions (one per browser/device). The endpoint is an opaque push-service URL.';

create index push_subscriptions_owner_idx on public.push_subscriptions (owner_id);

alter table public.push_subscriptions enable row level security;

create policy "push_subscriptions: owner full access" on public.push_subscriptions
  for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

revoke all on public.push_subscriptions from anon;

-- ---------------------------------------------------------------------------
-- What has already been notified
-- ---------------------------------------------------------------------------

-- The due date a notification was sent for. A repeating reminder moves its
-- due_at when ticked off, so a new due date gets a new notification.
alter table public.reminders add column notified_due_at timestamptz;

-- When the owner was last notified about a staff reply on this ticket.
alter table public.tickets add column reply_notified_at timestamptz;

-- ---------------------------------------------------------------------------
-- Server-only functions used by the send-push Edge Function
-- ---------------------------------------------------------------------------

-- Reminders whose alarm time (due_at minus alarm_minutes) has come, not done,
-- not yet notified for this due date, and not more than a day overdue (so an
-- old backlog isn't sent all at once).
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
  order by r.due_at
  limit least(greatest(coalesce(p_limit, 500), 1), 2000);
$$;

-- Tickets with a staff reply the owner hasn't opened and hasn't been notified about.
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
  order by t.last_message_at
  limit least(greatest(coalesce(p_limit, 500), 1), 2000);
$$;

revoke all on function public.push_due_reminders(integer) from public, anon, authenticated;
revoke all on function public.push_unread_replies(integer) from public, anon, authenticated;
grant execute on function public.push_due_reminders(integer) to service_role;
grant execute on function public.push_unread_replies(integer) to service_role;

-- ---------------------------------------------------------------------------
-- save_push_subscription: this browser's subscription now belongs to the
-- signed-in user (a shared phone may have been subscribed by someone else).
-- Only the browser knows its endpoint and keys, so taking over the row is safe.
-- ---------------------------------------------------------------------------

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
  delete from public.push_subscriptions where endpoint = p_endpoint and owner_id <> auth.uid();
  insert into public.push_subscriptions (owner_id, endpoint, p256dh, auth, lang)
  values (auth.uid(), p_endpoint, p_p256dh, p_auth, coalesce(p_lang, 'en'))
  on conflict (endpoint) do update set p256dh = excluded.p256dh, auth = excluded.auth, lang = excluded.lang;
end;
$$;

revoke all on function public.save_push_subscription(text, text, text, text) from public, anon;
grant execute on function public.save_push_subscription(text, text, text, text) to authenticated;
