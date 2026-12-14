-- Shared, database-backed events and global announcements.
-- Safe to run repeatedly in the Supabase SQL Editor.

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
on public.game_events for select using (true);

drop policy if exists "Admins can insert game events" on public.game_events;
create policy "Admins can insert game events"
on public.game_events for insert to authenticated
with check (exists (
  select 1 from public.profiles p
  where p.id = auth.uid() and p.role in ('admin', 'owner')
));

drop policy if exists "Admins can update game events" on public.game_events;
create policy "Admins can update game events"
on public.game_events for update to authenticated
using (exists (
  select 1 from public.profiles p
  where p.id = auth.uid() and p.role in ('admin', 'owner')
))
with check (exists (
  select 1 from public.profiles p
  where p.id = auth.uid() and p.role in ('admin', 'owner')
));

insert into public.game_events (event_key, label, active, rate)
values
  ('christmas', 'Jul-Event', false, 2),
  ('olle', 'Olle Event', false, 0.01),
  ('lucas', 'Lucas Event', false, 0.55),
  ('william', 'William Event', false, 0.5),
  ('linnea', 'Linnea Event', false, 3),
  ('theo', 'Theo Event', false, 0.1),
  ('dumpling', 'Dumpling Event', false, 0.8),
  ('manna', 'Manna Event', false, 0.9),
  ('tilda', 'Tilda Event', false, 0.8),
  ('bob', 'Bob Event', false, 0.5),
  ('glitchfall', 'Simpsons: Pibby-katastrofen', false, 2),
  ('rhythmrush', 'Family Guy: Quahogs undergång', false, 2),
  ('kanto', 'Kanto Region-event', false, 1.5),
  ('johto', 'Johto Region-event', false, 1.5),
  ('hoenn', 'Hoenn Region-event', false, 1.5),
  ('sinnoh', 'Sinnoh Region-event', false, 1.5),
  ('unova', 'Unova Region-event', false, 1.5),
  ('kalos', 'Kalos Region-event', false, 1.5),
  ('alola', 'Alola Region-event', false, 1.5),
  ('galar', 'Galar Region-event', false, 1.5),
  ('paldea', 'Paldea Region-event', false, 1.5),
  ('vida', 'Vida Event', false, 2)
on conflict (event_key) do update set
  label = excluded.label,
  rate = excluded.rate,
  updated_at = now();

create table if not exists public.game_announcements (
  id integer primary key check (id = 1),
  message text not null default '' check (char_length(message) <= 500),
  author_username text not null default 'Admin',
  updated_at timestamptz not null default now()
);

alter table public.game_announcements
  add column if not exists author_username text not null default 'Admin';

alter table public.game_announcements enable row level security;
grant select on public.game_announcements to anon, authenticated;
grant insert, update on public.game_announcements to authenticated;

drop policy if exists "Global announcement is readable by everyone" on public.game_announcements;
create policy "Global announcement is readable by everyone"
on public.game_announcements for select using (true);

drop policy if exists "Admins can insert global announcement" on public.game_announcements;
create policy "Admins can insert global announcement"
on public.game_announcements for insert to authenticated
with check (exists (
  select 1 from public.profiles p
  where p.id = auth.uid() and p.role in ('admin', 'owner')
));

drop policy if exists "Admins can update global announcement" on public.game_announcements;
create policy "Admins can update global announcement"
on public.game_announcements for update to authenticated
using (exists (
  select 1 from public.profiles p
  where p.id = auth.uid() and p.role in ('admin', 'owner')
))
with check (exists (
  select 1 from public.profiles p
  where p.id = auth.uid() and p.role in ('admin', 'owner')
));

insert into public.game_announcements (id, message, author_username)
values (1, '', 'Admin')
on conflict (id) do nothing;
