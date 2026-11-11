-- Shared, database-backed event settings for Pokémon Matteäventyr.
-- Run once in Supabase SQL Editor.

create table if not exists public.game_events (
  event_key text primary key,
  label text not null,
  active boolean not null default false,
  rate numeric not null default 0 check (rate >= 0 and rate <= 100),
  updated_at timestamptz not null default now()
);

alter table public.game_events enable row level security;
grant select on public.game_events to anon, authenticated;
grant insert, update on public.game_events to authenticated;

drop policy if exists "Game events are readable by everyone" on public.game_events;
create policy "Game events are readable by everyone"
on public.game_events for select
using (true);

drop policy if exists "Admins can insert game events" on public.game_events;
create policy "Admins can insert game events"
on public.game_events for insert to authenticated
with check (
  exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role in ('admin', 'owner')
  )
);

drop policy if exists "Admins can update game events" on public.game_events;
create policy "Admins can update game events"
on public.game_events for update to authenticated
using (
  exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role in ('admin', 'owner')
  )
)
with check (
  exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role in ('admin', 'owner')
  )
);
