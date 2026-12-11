-- Shared, admin-editable text and reward names for the two event campaigns.
-- Safe to run repeatedly in the Supabase SQL Editor.

create table if not exists public.event_campaign_texts (
  campaign_key text primary key check (campaign_key in ('glitchfall', 'rhythmrush')),
  title text not null check (char_length(title) between 1 and 100),
  story_text text not null default '' check (char_length(story_text) <= 8000),
  character_names jsonb not null default '["Belöning 1", "Belöning 2", "Belöning 3", "Belöning 4"]'::jsonb
    check (case
      when jsonb_typeof(character_names) = 'array' then jsonb_array_length(character_names) = 4
      else false
    end),
  updated_at timestamptz not null default now()
);

alter table public.event_campaign_texts enable row level security;
grant select on public.event_campaign_texts to anon, authenticated;
grant insert, update on public.event_campaign_texts to authenticated;

drop policy if exists "Campaign text is readable by everyone" on public.event_campaign_texts;
create policy "Campaign text is readable by everyone"
on public.event_campaign_texts for select
using (true);

drop policy if exists "Admins can insert campaign text" on public.event_campaign_texts;
create policy "Admins can insert campaign text"
on public.event_campaign_texts for insert to authenticated
with check (exists (
  select 1 from public.profiles p
  where p.id = auth.uid() and p.role in ('admin', 'owner')
));

drop policy if exists "Admins can update campaign text" on public.event_campaign_texts;
create policy "Admins can update campaign text"
on public.event_campaign_texts for update to authenticated
using (exists (
  select 1 from public.profiles p
  where p.id = auth.uid() and p.role in ('admin', 'owner')
))
with check (exists (
  select 1 from public.profiles p
  where p.id = auth.uid() and p.role in ('admin', 'owner')
));
