-- Gopalan AI: support tickets (#35)
--
-- A user raises a ticket (category, subject, first message, optionally one of
-- their saved analyses); admins answer. Users see only their own tickets;
-- admins see all. Messages can't be edited or deleted.
--
-- Run once after 20261130000000_reminders.sql:
-- SQL Editor -> New query -> paste -> Run.

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.tickets (
  id                 uuid primary key default gen_random_uuid(),
  owner_id           uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  category           text not null
                     check (category in ('wrong_score', 'wrong_breed', 'app_problem', 'health', 'feeding', 'other')),
  subject            text not null check (char_length(btrim(subject)) between 3 and 120),
  analysis_id        uuid references public.analyses (id) on delete set null,
  status             text not null default 'open' check (status in ('open', 'answered', 'closed')),
  user_unread        boolean not null default false,   -- true after a staff reply the user hasn't opened yet
  sent_to_review_at  timestamptz,                      -- admin sent the linked analysis to the review queue (part 2)
  last_message_at    timestamptz not null default now(),
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

comment on column public.tickets.user_unread is 'Set when staff replies; the owner clears it by opening the ticket.';

create index tickets_owner_idx on public.tickets (owner_id, last_message_at desc);
create index tickets_status_idx on public.tickets (status, last_message_at desc);

create trigger tickets_updated_at before update on public.tickets
  for each row execute function public.set_updated_at();

create table public.ticket_messages (
  id          uuid primary key default gen_random_uuid(),
  ticket_id   uuid not null references public.tickets (id) on delete cascade,
  author_id   uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  from_staff  boolean not null default false,          -- set by the database, never trusted from the client
  body        text not null check (char_length(btrim(body)) between 1 and 4000),
  created_at  timestamptz not null default now()
);

create index ticket_messages_ticket_idx on public.ticket_messages (ticket_id, created_at);

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------

-- Owners may only close/reopen their ticket and mark it read. Everything else
-- (category, subject, analysis, review flag, 'answered') is for admins or for
-- the message trigger below.
create or replace function public.tickets_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- Admins, and the message trigger below (it runs as the table owner, not as
  -- the API role), may change anything.
  if public.app_role() = 'admin' or current_user not in ('authenticated', 'anon') then
    return new;
  end if;
  if new.owner_id is distinct from old.owner_id
     or new.category is distinct from old.category
     or new.subject is distinct from old.subject
     or new.analysis_id is distinct from old.analysis_id
     or new.sent_to_review_at is distinct from old.sent_to_review_at
     or new.last_message_at is distinct from old.last_message_at
     or new.created_at is distinct from old.created_at
     or (new.status is distinct from old.status and new.status not in ('open', 'closed'))
     or (new.user_unread and not old.user_unread) then
    raise exception 'You can only close, reopen or mark your ticket as read'
      using errcode = 'insufficient_privilege';
  end if;
  return new;
end;
$$;

create trigger tickets_guard before update on public.tickets
  for each row execute function public.tickets_guard();

-- Who wrote the message is decided here, not by the client.
create or replace function public.ticket_messages_set_author()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.author_id := auth.uid();
  new.from_staff := public.app_role() = 'admin';
  new.created_at := now();
  return new;
end;
$$;

create trigger ticket_messages_set_author before insert on public.ticket_messages
  for each row execute function public.ticket_messages_set_author();

-- A staff reply marks the ticket answered and unread for the owner; a reply
-- from the owner (re)opens it.
create or replace function public.ticket_messages_sync()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.tickets t
     set last_message_at = new.created_at,
         status = case when new.from_staff then 'answered' else 'open' end,
         user_unread = case when new.from_staff then true else t.user_unread end
   where t.id = new.ticket_id;
  return new;
end;
$$;

create trigger ticket_messages_sync after insert on public.ticket_messages
  for each row execute function public.ticket_messages_sync();

-- ---------------------------------------------------------------------------
-- Row-level security
-- ---------------------------------------------------------------------------

alter table public.tickets enable row level security;
alter table public.ticket_messages enable row level security;

-- owners: read their tickets; create them only for themselves and only with their own analyses
create policy "tickets: owner read" on public.tickets
  for select to authenticated
  using (owner_id = (select auth.uid()));

create policy "tickets: owner insert" on public.tickets
  for insert to authenticated
  with check (
    owner_id = (select auth.uid())
    and status = 'open'
    and not user_unread
    and sent_to_review_at is null
    and (
      analysis_id is null
      or exists (select 1 from public.analyses a where a.id = analysis_id and a.owner_id = (select auth.uid()))
    )
  );

create policy "tickets: owner update" on public.tickets
  for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

-- admins: everything except deleting
create policy "tickets: admin read" on public.tickets
  for select to authenticated
  using ((select public.app_role()) = 'admin');

create policy "tickets: admin update" on public.tickets
  for update to authenticated
  using ((select public.app_role()) = 'admin')
  with check ((select public.app_role()) = 'admin');

-- messages: visible with the ticket; owners write on their own open/answered
-- tickets that aren't closed (reopen first), admins on any
create policy "ticket_messages: read with ticket" on public.ticket_messages
  for select to authenticated
  using (
    exists (select 1 from public.tickets t where t.id = ticket_id and t.owner_id = (select auth.uid()))
    or (select public.app_role()) = 'admin'
  );

create policy "ticket_messages: owner insert" on public.ticket_messages
  for insert to authenticated
  with check (
    exists (
      select 1 from public.tickets t
      where t.id = ticket_id and t.owner_id = (select auth.uid()) and t.status <> 'closed'
    )
  );

create policy "ticket_messages: admin insert" on public.ticket_messages
  for insert to authenticated
  with check ((select public.app_role()) = 'admin');

revoke all on public.tickets from anon;
revoke all on public.ticket_messages from anon;

-- ---------------------------------------------------------------------------
-- create_ticket: the ticket and its first message in one step (runs as the
-- caller, so all the rules above apply)
-- ---------------------------------------------------------------------------

create or replace function public.create_ticket(
  p_category text,
  p_subject text,
  p_body text,
  p_analysis_id uuid default null
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_id uuid;
begin
  insert into public.tickets (category, subject, analysis_id)
  values (p_category, btrim(p_subject), p_analysis_id)
  returning id into v_id;

  insert into public.ticket_messages (ticket_id, body) values (v_id, btrim(p_body));
  return v_id;
end;
$$;

revoke all on function public.create_ticket(text, text, text, uuid) from public, anon;
grant execute on function public.create_ticket(text, text, text, uuid) to authenticated;
