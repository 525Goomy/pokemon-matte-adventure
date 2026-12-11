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

insert into public.event_campaign_texts (campaign_key, title, story_text, character_names)
values
  (
    'glitchfall',
    'Simpsons: Pibby-katastrofen',
    E'Springfield är infekterat!\n\nVARNING! EN OKÄND INFEKTION HAR TAGIT ÖVER SPRINGFIELD!\n\nPibby-smittan har spridit sig över hela Springfield. Invånarna förvandlas till korrumperade versioner av sig själva och verkligheten börjar gå sönder.\n\nKan du besegra infektionen och rädda Springfield innan allt försvinner?\n\nEVENTINNEHÅLL\n• Infekterade Springfield\n• Korrumperade Simpsons-karaktärer\n• Episka FNF-musikstrider\n• Stora bossfighter\n• Exklusiva eventbelöningar\n• Hemliga karaktärer att låsa upp\n\nEVENTUPPDRAG: Besegra de infekterade karaktärerna och stoppa smittan!\n\nEVENTSTATUS: INFEKTIONEN HAR BÖRJAT!',
    '["Korrumperad Springfield-karaktär 1", "Korrumperad Springfield-karaktär 2", "Korrumperad Springfield-karaktär 3", "Korrumperad Springfield-karaktär 4"]'::jsonb
  ),
  (
    'rhythmrush',
    'Family Guy: Quahogs undergång',
    E'Ingen går säker i Quahog!\n\nQUAHOG HAR FALLIT!\n\nEn mystisk svart infektion har invaderat Quahog. Peter, Stewie, Brian och resten av staden hotas av den märkliga smittan.\n\nVärlden blir allt mer korrumperad. Samla dina krafter, utmana de infekterade och kämpa dig fram till den slutliga bossen!\n\nEVENTINNEHÅLL\n• Infekterade Quahog\n• Korrumperade Family Guy-karaktärer\n• Intensiva FNF-musikstrider\n• Svåra bossfighter\n• Exklusiva eventbelöningar\n• Hemliga karaktärer att låsa upp\n\nEVENTUPPDRAG: Överlev infektionen och återta Quahog!\n\nEVENTSTATUS: QUAHOG ÄR UNDER ATTACK!',
    '["Peter (korrumperad)", "Stewie (korrumperad)", "Brian (korrumperad)", "Quahog-invånare (korrumperad)"]'::jsonb
  )
on conflict (campaign_key) do update set
  title = excluded.title,
  story_text = excluded.story_text,
  character_names = excluded.character_names,
  updated_at = now()
where public.event_campaign_texts.story_text = ''
   or public.event_campaign_texts.title in ('Glitch-event', 'Rytm-event', 'Glitchhavet: Den vita sprickan', 'Resonansrummet: Hjärtats takt');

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
