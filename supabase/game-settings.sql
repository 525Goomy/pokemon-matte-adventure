-- Add persistent global shiny chance controlled by admin/owner.
-- Safe to run repeatedly.
create table if not exists public.game_settings (
  setting_key text primary key,
  setting_value numeric not null,
  updated_at timestamptz not null default now(),
  constraint game_settings_shiny_chance_range check (
    setting_key <> 'shiny_chance' or (setting_value >= 0 and setting_value <= 100)
  )
);

alter table public.game_settings
  drop constraint if exists game_settings_shiny_chance_range;
alter table public.game_settings
  add constraint game_settings_shiny_chance_range check (
    setting_key <> 'shiny_chance' or (setting_value >= 0 and setting_value <= 100)
  );

alter table public.game_settings enable row level security;
grant select on public.game_settings to anon, authenticated;
grant insert, update on public.game_settings to authenticated;

drop policy if exists "Game settings are readable by everyone" on public.game_settings;
create policy "Game settings are readable by everyone"
on public.game_settings for select using (true);

drop policy if exists "Admins can insert game settings" on public.game_settings;
create policy "Admins can insert game settings"
on public.game_settings for insert to authenticated
with check (exists (
  select 1 from public.profiles p
  where p.id = auth.uid() and p.role in ('admin', 'owner')
));

drop policy if exists "Admins can update game settings" on public.game_settings;
create policy "Admins can update game settings"
on public.game_settings for update to authenticated
using (exists (
  select 1 from public.profiles p
  where p.id = auth.uid() and p.role in ('admin', 'owner')
))
with check (exists (
  select 1 from public.profiles p
  where p.id = auth.uid() and p.role in ('admin', 'owner')
));

insert into public.game_settings (setting_key, setting_value)
values ('shiny_chance', 12)
on conflict (setting_key) do nothing;
