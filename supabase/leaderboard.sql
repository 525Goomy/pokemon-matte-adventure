-- Shared leaderboard for Pokémon Matteäventyr.
-- Run this once in Supabase SQL Editor.

create table if not exists public.leaderboard (
  user_id uuid primary key references auth.users(id) on delete cascade,
  username text not null,
  money bigint not null default 0 check (money >= 0),
  play_seconds bigint not null default 0 check (play_seconds >= 0),
  caught bigint not null default 0 check (caught >= 0),
  updated_at timestamptz not null default now()
);

create index if not exists leaderboard_money_idx on public.leaderboard (money desc);
create index if not exists leaderboard_time_idx on public.leaderboard (play_seconds desc);
create index if not exists leaderboard_caught_idx on public.leaderboard (caught desc);

alter table public.leaderboard enable row level security;
grant select on public.leaderboard to anon, authenticated;
grant insert, update on public.leaderboard to authenticated;

drop policy if exists "Leaderboard is visible to everyone" on public.leaderboard;
create policy "Leaderboard is visible to everyone"
on public.leaderboard for select
using (true);

drop policy if exists "Players can insert their own leaderboard row" on public.leaderboard;
create policy "Players can insert their own leaderboard row"
on public.leaderboard for insert to authenticated
with check (
  auth.uid() = user_id
  and exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.username = username
  )
);

drop policy if exists "Players can update their own leaderboard row" on public.leaderboard;
create policy "Players can update their own leaderboard row"
on public.leaderboard for update to authenticated
using (auth.uid() = user_id)
with check (
  auth.uid() = user_id
  and exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.username = username
  )
);

-- Do not allow a browser session to promote itself by editing its profile.
drop policy if exists "Users can update own profile" on public.profiles;
