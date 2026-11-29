-- Reminders (#34): feeding times, vaccination, deworming, breeding cycle, BCS re-check, custom.
-- Owners only. A repeating reminder keeps one row: ticking it off moves `due_at` to the next date.

create table public.reminders (
  id            uuid primary key default gen_random_uuid(),
  owner_id      uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  animal_id     uuid references public.animals (id) on delete cascade,
  kind          text not null check (kind in ('feeding', 'vaccination', 'deworming', 'breeding', 'bcs_check', 'custom')),
  title         text not null check (char_length(title) between 1 and 120),
  notes         text check (char_length(notes) <= 1000),
  due_at        timestamptz not null,
  repeat        text not null default 'none'
                check (repeat in ('none', 'daily', 'weekly', 'monthly', 'yearly', 'every_n_days')),
  repeat_days   integer check (repeat_days between 1 and 365),
  alarm_minutes integer not null default 0 check (alarm_minutes between 0 and 10080),  -- remind this long before (max 7 days)
  done_at       timestamptz,       -- one-off reminders: when it was done
  last_done_at  timestamptz,       -- repeating reminders: when it was last ticked off
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint reminders_repeat_days check ((repeat = 'every_n_days') = (repeat_days is not null))
);

create index reminders_owner_due_idx on public.reminders (owner_id, due_at) where done_at is null;
create index reminders_animal_idx on public.reminders (animal_id, due_at);

create trigger reminders_updated_at before update on public.reminders
  for each row execute function public.set_updated_at();

alter table public.reminders enable row level security;

-- owners manage their own reminders and may only link their own animals
create policy "reminders: owner full access" on public.reminders
  for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (
    owner_id = (select auth.uid())
    and (
      animal_id is null
      or exists (select 1 from public.animals a where a.id = animal_id and a.owner_id = (select auth.uid()))
    )
  );

revoke all on public.reminders from anon;
