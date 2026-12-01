-- Gopalan AI: reminder history (#96)
--
-- Every "Mark done" is recorded in reminder_log, so the app can show what was
-- done and when, and undo a mistaken tap. The title, type and animal are copied
-- into the log, so the history stays readable after a reminder is deleted.

create table public.reminder_log (
  id                uuid primary key default gen_random_uuid(),
  owner_id          uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  reminder_id       uuid references public.reminders (id) on delete set null,
  animal_id         uuid references public.animals (id) on delete cascade,
  kind              text not null check (kind in ('feeding', 'vaccination', 'deworming', 'breeding', 'bcs_check', 'custom')),
  title             text not null check (char_length(title) between 1 and 120),
  due_at            timestamptz not null,   -- the occurrence that was done
  done_at           timestamptz not null default now(),
  prev_last_done_at timestamptz             -- for undo: the reminder's last_done_at before this tick
);

create index reminder_log_owner_idx on public.reminder_log (owner_id, done_at desc);
create index reminder_log_animal_idx on public.reminder_log (animal_id, done_at desc);
create index reminder_log_reminder_idx on public.reminder_log (reminder_id, done_at desc);

alter table public.reminder_log enable row level security;

-- Owners read their own history and may delete entries (undo). Entries are
-- written by complete_reminder() below, which runs as the caller, so the
-- insert rule also applies there.
create policy "reminder_log: owner reads" on public.reminder_log
  for select to authenticated using (owner_id = (select auth.uid()));

create policy "reminder_log: owner deletes" on public.reminder_log
  for delete to authenticated using (owner_id = (select auth.uid()));

create policy "reminder_log: owner adds" on public.reminder_log
  for insert to authenticated
  with check (
    owner_id = (select auth.uid())
    and (
      animal_id is null
      or exists (select 1 from public.animals a where a.id = animal_id and a.owner_id = (select auth.uid()))
    )
  );

revoke all on public.reminder_log from anon;

-- ---------------------------------------------------------------------------
-- complete_reminder: log the occurrence and tick it off in one step.
-- A one-off reminder gets done_at; a repeating one moves to p_next_due (the
-- app works out the next date in the farmer's local calendar).
-- Returns {"reminder": <the updated reminder>, "log_id": <uuid>}.
-- ---------------------------------------------------------------------------

create or replace function public.complete_reminder(p_id uuid, p_next_due timestamptz default null)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  r public.reminders;
  v_log uuid;
begin
  select * into r from public.reminders where id = p_id and done_at is null for update;
  if not found then
    raise exception 'reminder not found or already done' using errcode = 'P0002';
  end if;
  if r.repeat <> 'none' and (p_next_due is null or p_next_due <= r.due_at) then
    raise exception 'the next date must be after the current one' using errcode = '22023';
  end if;

  insert into public.reminder_log (reminder_id, animal_id, kind, title, due_at, prev_last_done_at)
  values (r.id, r.animal_id, r.kind, r.title, r.due_at, r.last_done_at)
  returning id into v_log;

  if r.repeat = 'none' then
    update public.reminders set done_at = now() where id = r.id returning * into r;
  else
    update public.reminders set due_at = p_next_due, last_done_at = now() where id = r.id returning * into r;
  end if;

  return jsonb_build_object('reminder', to_jsonb(r), 'log_id', v_log);
end;
$$;

revoke all on function public.complete_reminder(uuid, timestamptz) from public, anon;
grant execute on function public.complete_reminder(uuid, timestamptz) to authenticated;

-- ---------------------------------------------------------------------------
-- undo_reminder_done: take back the latest tick of a reminder. The reminder
-- returns to the occurrence that was ticked off, and the log entry is removed.
-- Returns the reminder.
-- ---------------------------------------------------------------------------

create or replace function public.undo_reminder_done(p_log_id uuid)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  l public.reminder_log;
  r public.reminders;
begin
  select * into l from public.reminder_log where id = p_log_id;
  if not found or l.reminder_id is null then
    raise exception 'nothing to undo' using errcode = 'P0002';
  end if;
  if exists (select 1 from public.reminder_log x
             where x.reminder_id = l.reminder_id and x.done_at > l.done_at) then
    raise exception 'only the latest tick can be undone' using errcode = '22023';
  end if;

  update public.reminders
     set due_at = l.due_at, done_at = null, last_done_at = l.prev_last_done_at
   where id = l.reminder_id
   returning * into r;
  if not found then
    raise exception 'nothing to undo' using errcode = 'P0002';
  end if;

  delete from public.reminder_log where id = l.id;
  return to_jsonb(r);
end;
$$;

revoke all on function public.undo_reminder_done(uuid) from public, anon;
grant execute on function public.undo_reminder_done(uuid) to authenticated;
