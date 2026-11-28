-- Feed calculator (#33): each farmer's own feed prices and saved feeding plans.
-- Owners only; the plan itself is calculated by the API (/ration/plan) and stored as returned.

-- ---------------------------------------------------------------- feed prices

create table public.feed_prices (
  owner_id      uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  feed_id       text not null check (feed_id ~ '^[a-z0-9_]{1,60}$'),
  price_per_kg  numeric(8, 2) not null check (price_per_kg >= 0 and price_per_kg <= 1000),
  updated_at    timestamptz not null default now(),
  primary key (owner_id, feed_id)
);

create trigger feed_prices_updated_at before update on public.feed_prices
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------- feed plans

create table public.feed_plans (
  id            uuid primary key default gen_random_uuid(),
  owner_id      uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  animal_id     uuid references public.animals (id) on delete cascade,
  created_at    timestamptz not null default now(),
  inputs        jsonb not null,                 -- animal details and feeds offered (with prices)
  result        jsonb not null,                 -- needs, plan and comparison as returned by the API
  cost_per_day  numeric(10, 2) check (cost_per_day >= 0),
  status        text not null check (status in ('balanced', 'short'))
);

create index feed_plans_owner_idx on public.feed_plans (owner_id, created_at desc);
create index feed_plans_animal_idx on public.feed_plans (animal_id, created_at desc);

-- ---------------------------------------------------------------- security

alter table public.feed_prices enable row level security;
alter table public.feed_plans  enable row level security;

create policy "feed_prices: owner full access" on public.feed_prices
  for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

-- owners manage their own plans and may only link their own animals
create policy "feed_plans: owner full access" on public.feed_plans
  for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (
    owner_id = (select auth.uid())
    and (
      animal_id is null
      or exists (select 1 from public.animals a where a.id = animal_id and a.owner_id = (select auth.uid()))
    )
  );

revoke all on public.feed_prices, public.feed_plans from anon;
