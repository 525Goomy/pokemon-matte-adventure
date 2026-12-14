-- Shared, database-backed events and global announcements.
-- Safe to run repeatedly in the Supabase SQL Editor.

create table if not exists public.game_events (
  event_key text primary key,
  label text not null,
  active boolean not null default false,
  rate numeric not null default 0 check (rate >= 0 and rate <= 100),
  starts_at timestamptz,
  ends_at timestamptz,
  event_data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.game_events
  add column if not exists starts_at timestamptz,
  add column if not exists ends_at timestamptz,
  add column if not exists event_data jsonb not null default '{}'::jsonb;

alter table public.game_events enable row level security;
grant select on public.game_events to anon, authenticated;
grant insert, update, delete on public.game_events to authenticated;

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

drop policy if exists "Admins can delete game events" on public.game_events;
create policy "Admins can delete game events"
on public.game_events for delete to authenticated
using (exists (
  select 1 from public.profiles p
  where p.id = auth.uid() and p.role in ('admin', 'owner')
));

insert into public.game_events (event_key, label, active, rate, event_data)
values
  ('christmas', 'Jul-Event', false, 2, '{}'::jsonb),
  ('olle', 'Olle Event', false, 0.01, '{}'::jsonb),
  ('lucas', 'Lucas Event', false, 0.55, '{}'::jsonb),
  ('william', 'William Event', false, 0.5, '{}'::jsonb),
  ('linnea', 'Linnea Event', false, 3, '{}'::jsonb),
  ('theo', 'Theo Event', false, 0.1, '{}'::jsonb),
  ('dumpling', 'Dumpling Event', false, 0.8, '{}'::jsonb),
  ('manna', 'Manna Event', false, 0.9, '{}'::jsonb),
  ('tilda', 'Tilda Event', false, 0.8, '{}'::jsonb),
  ('bob', 'Bob Event', false, 0.5, '{}'::jsonb),
  ('glitchfall', 'Simpsons: Pibby-katastrofen', false, 2, '{}'::jsonb),
  ('rhythmrush', 'Family Guy: Quahogs undergång', false, 2, '{}'::jsonb),
  ('kanto', 'Kanto Region-event', false, 1.5, '{}'::jsonb),
  ('johto', 'Johto Region-event', false, 1.5, '{}'::jsonb),
  ('hoenn', 'Hoenn Region-event', false, 1.5, '{}'::jsonb),
  ('sinnoh', 'Sinnoh Region-event', false, 1.5, '{}'::jsonb),
  ('unova', 'Unova Region-event', false, 1.5, '{}'::jsonb),
  ('kalos', 'Kalos Region-event', false, 1.5, '{}'::jsonb),
  ('alola', 'Alola Region-event', false, 1.5, '{}'::jsonb),
  ('galar', 'Galar Region-event', false, 1.5, '{}'::jsonb),
  ('paldea', 'Paldea Region-event', false, 1.5, '{}'::jsonb),
  ('vida', 'Vida Event', false, 2, '{}'::jsonb),
  ('simpsons-pibby-2', 'Simpsons Pibby FNF Event 2', false, 2, '{"category":"FNF","currency_name":"Eventpoäng","description":"Nya rytmutmaningar, eventpoäng och exklusiva Pokémon-belöningar.","pokemon_ids":[25,133,94,150,151]}'),
  ('family-guy-pibby-2', 'Family Guy Pibby FNF Event 2', false, 2, '{"category":"FNF","currency_name":"Eventpoäng","description":"Nya rytmutmaningar, special-Pokémon och unika eventmärken.","pokemon_ids":[39,63,52,133,150]}'),
  ('sonic-fnf', 'Sonic FNF Event', false, 2, '{"category":"FNF","currency_name":"Eventpoäng","description":"Snabba rytmutmaningar och samlarbelöningar.","pokemon_ids":[25,135,26,100,101]}'),
  ('indie-cross', 'Indie Cross Event', false, 2, '{"category":"Special","currency_name":"Eventpoäng","description":"Utmaningar inspirerade av indiespel och unika eventföremål.","pokemon_ids":[94,133,150,282,448]}'),
  ('minecraft', 'Minecraft Event', false, 2, '{"category":"Special","currency_name":"Eventpoäng","description":"Utforska, samla poäng och hitta Pokémon med sten- och grotttema.","pokemon_ids":[74,95,76,299,476]}'),
  ('halloween', 'Halloween Event', false, 2, '{"category":"Säsong","currency_name":"Pumpapoäng","description":"Spöktema, kvällsuppdrag och kusliga Pokédex-belöningar.","pokemon_ids":[92,93,94,200,442]}'),
  ('christmas-event', 'Christmas Event', false, 2, '{"category":"Säsong","currency_name":"Julpoäng","description":"Vinteruppdrag, julklappar och Pokémon från Pokédexet.","pokemon_ids":[25,133,225,471,582]}'),
  ('easter', 'Easter Event', false, 2, '{"category":"Säsong","currency_name":"Äggpoäng","description":"Äggjakt, vårutmaningar och samlarbelöningar.","pokemon_ids":[172,175,113,183,440]}'),
  ('summer', 'Summer Event', false, 2, '{"category":"Säsong","currency_name":"Solpoäng","description":"Sommaruppdrag och Pokémon med strand- och havstema.","pokemon_ids":[118,120,131,134,320]}'),
  ('winter', 'Winter Event', false, 2, '{"category":"Säsong","currency_name":"Snöpoäng","description":"Isutmaningar och snöiga Pokédex-belöningar.","pokemon_ids":[220,221,225,215,471]}'),
  ('valentines', 'Valentine''s Event', false, 2, '{"category":"Säsong","currency_name":"Hjärtpoäng","description":"Hjärtuppdrag och vänskapsbelöningar.","pokemon_ids":[35,39,176,183,440]}'),
  ('april-fools', 'April Fools Event', false, 2, '{"category":"Säsong","currency_name":"Tokpoäng","description":"Tokiga uppdrag och överraskningar från Pokédexet.","pokemon_ids":[54,83,132,201,202]}'),
  ('new-year', 'New Year Event', false, 2, '{"category":"Säsong","currency_name":"Nyårspoäng","description":"Fyrverkeriutmaningar och årsskiftesbelöningar.","pokemon_ids":[25,202,385,487,570]}'),
  ('shiny-weekend', 'Shiny Weekend', false, 2, '{"category":"Pokémon","currency_name":"Glitterpoäng","description":"Ökad shiny-chans och shiny-samlarmål.","pokemon_ids":[25,133,150,249,385],"shiny_multiplier":2}'),
  ('legendary-weekend', 'Legendary Weekend', false, 2, '{"category":"Pokémon","currency_name":"Legendpoäng","description":"Sällsynta möten och legendariska Pokédex-belöningar.","pokemon_ids":[150,151,249,250,384,483,493]}'),
  ('eevee-festival', 'Eevee Festival', false, 2, '{"category":"Pokémon","currency_name":"Eeveepoäng","description":"Eevee-familjen och utvecklingsutmaningar.","pokemon_ids":[133,134,135,136,196,197,470,471]}'),
  ('fossil-festival', 'Fossil Festival', false, 2, '{"category":"Pokémon","currency_name":"Fossilpoäng","description":"Fossilfynd, urtidsuppdrag och samlarbelöningar.","pokemon_ids":[138,140,142,345,347,408,410,696,698]}'),
  ('starter-festival', 'Starter Festival', false, 2, '{"category":"Pokémon","currency_name":"Startpoäng","description":"Start-Pokémon från många generationer.","pokemon_ids":[1,4,7,152,155,158,252,255,258,906]}'),
  ('regional-forms', 'Regional Forms Event', false, 2, '{"category":"Pokémon","currency_name":"Regionspoäng","description":"Upptäck regionala Pokémon och klara formutmaningar.","pokemon_ids":[26,27,37,50,52,77,83,100,128,222]}'),
  ('global-catch', 'Global Catch Challenge', false, 2, '{"category":"Globalt","currency_name":"Fångstpoäng","description":"Alla tränare hjälps åt att samla eventpoäng.","pokemon_ids":[25,133,150,385],"community_goal":10000}'),
  ('shiny-hunt', 'Shiny Hunt Competition', false, 2, '{"category":"Globalt","currency_name":"Jaktpoäng","description":"Samla shiny-Pokémon och jämför eventpoäng.","pokemon_ids":[25,133,172,201,385]}'),
  ('math-marathon', 'Math Marathon', false, 2, '{"category":"Globalt","currency_name":"Mattepoäng","description":"Svara rätt på mattefrågor för att samla eventpoäng.","pokemon_ids":[25,63,96,151]}'),
  ('battle-cup', 'Pokémon Battle Cup', false, 2, '{"category":"Globalt","currency_name":"Cup-poäng","description":"Klara stridsutmaningar och samla turneringsbelöningar.","pokemon_ids":[68,94,150,448]}'),
  ('weekend-xp', 'Weekend XP Boost', false, 2, '{"category":"Globalt","currency_name":"Helgpoäng","description":"Samla extra poäng under helgeventet.","pokemon_ids":[25,133,385],"xp_multiplier":2}'),
  ('mystery-pokemon', 'Mystery Pokémon', false, 2, '{"category":"Globalt","currency_name":"Mysteriepoäng","description":"Ett hemligt Pokémon-urval väntar under eventet.","pokemon_ids":[132,201,351,570]}'),
  ('community-goal', 'Community Goal', false, 2, '{"category":"Globalt","currency_name":"Gemenskapspoäng","description":"Bidra med eventpoäng till tränarnas gemensamma mål.","pokemon_ids":[25,133,150,151],"community_goal":10000}'),
  ('daily-login', 'Daily Login Event', false, 2, '{"category":"Globalt","currency_name":"Dagsbonuspoäng","description":"Samla eventpoäng genom dagliga matteutmaningar.","pokemon_ids":[172,175,133,385]}'),
  ('random-pokemon', 'Random Pokémon Event', false, 2, '{"category":"Special","currency_name":"Slumppoäng","description":"En slumpmässig Pokémon från eventpoolen dyker upp.","pokemon_ids":[25,54,83,133,201,151]}'),
  ('tiny-pokemon', 'Tiny Pokémon Event', false, 2, '{"category":"Special","currency_name":"Minipoäng","description":"Möt små Pokémon och klara storleksutmaningar.","pokemon_ids":[172,173,174,280,298,353],"size_mode":"tiny"}'),
  ('giant-pokemon', 'Giant Pokémon Event', false, 2, '{"category":"Special","currency_name":"Jättepoäng","description":"Möt stora Pokémon och klara styrkeutmaningar.","pokemon_ids":[143,149,321,376,445,800],"size_mode":"giant"}'),
  ('inverted-types', 'Inverted Types Event', false, 2, '{"category":"Special","currency_name":"Typ-poäng","description":"Klara omvända typ- och Pokédexutmaningar.","pokemon_ids":[6,9,3,150,149]}'),
  ('mystery-box', 'Mystery Box Event', false, 2, '{"category":"Special","currency_name":"Lådpoäng","description":"Samla eventpoäng och lås upp slumpmässiga Pokémonbelöningar.","pokemon_ids":[132,201,386]}'),
  ('double-rewards', 'Double Rewards Event', false, 2, '{"category":"Special","currency_name":"Dubbelpoäng","description":"Dubbla belöningar när du svarar rätt.","pokemon_ids":[25,133,385],"reward_multiplier":2}'),
  ('pokemon-takeover', 'Pokémon Takeover', false, 2, '{"category":"Special","currency_name":"Övertagspoäng","description":"En utvald grupp Pokémon tar över eventmötena.","pokemon_ids":[10,13,16,19,21,25]}'),
  ('rare-spawn', 'Rare Spawn Event', false, 2, '{"category":"Special","currency_name":"Sällsynthetspoäng","description":"Sällsynta Pokémon dyker upp oftare.","pokemon_ids":[147,150,151,249,250,385,905]}'),
  ('all-generations', 'All Generations Event', false, 2, '{"category":"Special","currency_name":"Generationspoäng","description":"Pokémon från många generationer möts i samma event.","pokemon_ids":[1,152,252,387,494,650,722,810,906]}'),
('chaos-event', 'Chaos Event', false, 2, '{"category":"Special","currency_name":"Kaospoäng","description":"Eventpoolen och utmaningarna ändras när eventet körs om.","pokemon_ids":[25,54,132,201,570]}'),
  ('pokemon-mutation-lab', 'Pokémon Mutation Lab', false, 2, '{"category":"Experiment och mysterium","currency_name":"Eventpoäng","description":"Pokémon Mutation Lab: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[132,201,351,386,772]}'::jsonb),
  ('professor-s-secret-formula', 'Professor''s Secret Formula', false, 2, '{"category":"Experiment och mysterium","currency_name":"Eventpoäng","description":"Professor''s Secret Formula: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[25,54,63,96,132]}'::jsonb),
  ('the-missing-pokemon-files', 'The Missing Pokémon Files', false, 2, '{"category":"Experiment och mysterium","currency_name":"Eventpoäng","description":"The Missing Pokémon Files: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[201,202,374,772,773]}'::jsonb),
  ('clone-laboratory', 'Clone Laboratory', false, 2, '{"category":"Experiment och mysterium","currency_name":"Eventpoäng","description":"Clone Laboratory: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[132,137,151,773,1025]}'::jsonb),
  ('the-forgotten-laboratory', 'The Forgotten Laboratory', false, 2, '{"category":"Experiment och mysterium","currency_name":"Eventpoäng","description":"The Forgotten Laboratory: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[81,82,137,474,849]}'::jsonb),
  ('dna-discovery', 'DNA Discovery', false, 2, '{"category":"Experiment och mysterium","currency_name":"Eventpoäng","description":"DNA Discovery: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[133,134,135,136,196,197]}'::jsonb),
  ('pokemon-x-ray-event', 'Pokémon X-Ray Event', false, 2, '{"category":"Experiment och mysterium","currency_name":"Eventpoäng","description":"Pokémon X-Ray Event: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[95,366,374,375,376]}'::jsonb),
  ('the-unknown-signal', 'The Unknown Signal', false, 2, '{"category":"Experiment och mysterium","currency_name":"Eventpoäng","description":"The Unknown Signal: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[100,101,337,338,800]}'::jsonb),
  ('secret-specimen-collection', 'Secret Specimen Collection', false, 2, '{"category":"Experiment och mysterium","currency_name":"Eventpoäng","description":"Secret Specimen Collection: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[147,148,149,249,250]}'::jsonb),
  ('professor-s-experiment-gone-wrong', 'Professor''s Experiment Gone Wrong', false, 2, '{"category":"Experiment och mysterium","currency_name":"Eventpoäng","description":"Professor''s Experiment Gone Wrong: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[132,201,386,772,773]}'::jsonb),
  ('pokemon-carnival', 'Pokémon Carnival', false, 2, '{"category":"Festival","currency_name":"Eventpoäng","description":"Pokémon Carnival: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[25,39,52,133,175]}'::jsonb),
  ('pokemon-circus', 'Pokémon Circus', false, 2, '{"category":"Festival","currency_name":"Eventpoäng","description":"Pokémon Circus: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[122,209,308,676,855]}'::jsonb),
  ('talent-show-festival', 'Talent Show Festival', false, 2, '{"category":"Festival","currency_name":"Eventpoäng","description":"Talent Show Festival: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[63,122,179,300,669]}'::jsonb),
  ('pokemon-fashion-week', 'Pokémon Fashion Week', false, 2, '{"category":"Festival","currency_name":"Eventpoäng","description":"Pokémon Fashion Week: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[300,301,676,682,683]}'::jsonb),
  ('pokemon-cooking-contest', 'Pokémon Cooking Contest', false, 2, '{"category":"Festival","currency_name":"Eventpoäng","description":"Pokémon Cooking Contest: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[4,7,104,440,511]}'::jsonb),
  ('pokemon-music-festival', 'Pokémon Music Festival', false, 2, '{"category":"Festival","currency_name":"Eventpoäng","description":"Pokémon Music Festival: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[39,40,176,700,743]}'::jsonb),
  ('pokemon-art-exhibition', 'Pokémon Art Exhibition', false, 2, '{"category":"Festival","currency_name":"Eventpoäng","description":"Pokémon Art Exhibition: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[150,151,385,483,484]}'::jsonb),
  ('pokemon-toy-festival', 'Pokémon Toy Festival', false, 2, '{"category":"Festival","currency_name":"Eventpoäng","description":"Pokémon Toy Festival: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[137,185,371,372,778]}'::jsonb),
  ('pokemon-parade', 'Pokémon Parade', false, 2, '{"category":"Festival","currency_name":"Eventpoäng","description":"Pokémon Parade: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[25,133,143,448,700]}'::jsonb),
  ('grand-pokemon-auction', 'Grand Pokémon Auction', false, 2, '{"category":"Festival","currency_name":"Eventpoäng","description":"Grand Pokémon Auction: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[37,38,52,53,131]}'::jsonb),
  ('lost-island-expedition', 'Lost Island Expedition', false, 2, '{"category":"Äventyr","currency_name":"Eventpoäng","description":"Lost Island Expedition: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[116,117,118,119,131]}'::jsonb),
  ('the-underground-kingdom', 'The Underground Kingdom', false, 2, '{"category":"Äventyr","currency_name":"Eventpoäng","description":"The Underground Kingdom: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[95,207,208,438,476]}'::jsonb),
  ('crystal-cavern-festival', 'Crystal Cavern Festival', false, 2, '{"category":"Äventyr","currency_name":"Eventpoäng","description":"Crystal Cavern Festival: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[74,75,76,303,703]}'::jsonb),
  ('the-abandoned-railway', 'The Abandoned Railway', false, 2, '{"category":"Äventyr","currency_name":"Eventpoäng","description":"The Abandoned Railway: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[81,82,436,437,529]}'::jsonb),
  ('sky-castle-expedition', 'Sky Castle Expedition', false, 2, '{"category":"Äventyr","currency_name":"Eventpoäng","description":"Sky Castle Expedition: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[16,17,18,373,714]}'::jsonb),
  ('the-hidden-garden', 'The Hidden Garden', false, 2, '{"category":"Äventyr","currency_name":"Eventpoäng","description":"The Hidden Garden: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[1,2,3,102,103]}'::jsonb),
  ('jungle-research-event', 'Jungle Research Event', false, 2, '{"category":"Äventyr","currency_name":"Eventpoäng","description":"Jungle Research Event: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[114,331,357,511,735]}'::jsonb),
  ('the-frozen-ship', 'The Frozen Ship', false, 2, '{"category":"Äventyr","currency_name":"Eventpoäng","description":"The Frozen Ship: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[221,225,361,613,614]}'::jsonb),
  ('treasure-map-event', 'Treasure Map Event', false, 2, '{"category":"Äventyr","currency_name":"Eventpoäng","description":"Treasure Map Event: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[52,53,427,428,777]}'::jsonb),
  ('the-haunted-hotel-mystery', 'The Haunted Hotel Mystery', false, 2, '{"category":"Äventyr","currency_name":"Eventpoäng","description":"The Haunted Hotel Mystery: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[92,93,94,200,769]}'::jsonb),
  ('robot-pokemon-takeover', 'Robot Pokémon Takeover', false, 2, '{"category":"Teknik","currency_name":"Eventpoäng","description":"Robot Pokémon Takeover: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[81,82,137,474,599]}'::jsonb),
  ('mecha-festival', 'Mecha Festival', false, 2, '{"category":"Teknik","currency_name":"Eventpoäng","description":"Mecha Festival: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[374,375,376,808,809]}'::jsonb),
  ('cyber-trainer-event', 'Cyber Trainer Event', false, 2, '{"category":"Teknik","currency_name":"Eventpoäng","description":"Cyber Trainer Event: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[68,94,150,448,800]}'::jsonb),
  ('pokemon-factory', 'Pokémon Factory', false, 2, '{"category":"Teknik","currency_name":"Eventpoäng","description":"Pokémon Factory: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[81,82,100,101,599]}'::jsonb),
  ('electric-grid-challenge', 'Electric Grid Challenge', false, 2, '{"category":"Teknik","currency_name":"Eventpoäng","description":"Electric Grid Challenge: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[25,26,125,135,179]}'::jsonb),
  ('hologram-pokemon-event', 'Hologram Pokémon Event', false, 2, '{"category":"Teknik","currency_name":"Eventpoäng","description":"Hologram Pokémon Event: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[137,474,772,773,800]}'::jsonb),
  ('ai-pokemon-tournament', 'AI Pokémon Tournament', false, 2, '{"category":"Teknik","currency_name":"Eventpoäng","description":"AI Pokémon Tournament: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[150,448,637,773,888]}'::jsonb),
  ('the-broken-pokedex', 'The Broken Pokédex', false, 2, '{"category":"Teknik","currency_name":"Eventpoäng","description":"The Broken Pokédex: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[137,399,474,772,773]}'::jsonb),
  ('rocket-engineering-festival', 'Rocket Engineering Festival', false, 2, '{"category":"Teknik","currency_name":"Eventpoäng","description":"Rocket Engineering Festival: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[81,82,299,436,437]}'::jsonb),
  ('virtual-reality-event', 'Virtual Reality Event', false, 2, '{"category":"Teknik","currency_name":"Eventpoäng","description":"Virtual Reality Event: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[132,137,201,474,773]}'::jsonb),
  ('pokemon-memory-masters', 'Pokémon Memory Masters', false, 2, '{"category":"Minispel","currency_name":"Eventpoäng","description":"Pokémon Memory Masters: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[201,359,385,708,710]}'::jsonb),
  ('hidden-object-challenge', 'Hidden Object Challenge', false, 2, '{"category":"Minispel","currency_name":"Eventpoäng","description":"Hidden Object Challenge: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[10,11,12,167,168]}'::jsonb),
  ('pokemon-jigsaw-festival', 'Pokémon Jigsaw Festival', false, 2, '{"category":"Minispel","currency_name":"Eventpoäng","description":"Pokémon Jigsaw Festival: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[132,201,333,352,778]}'::jsonb),
  ('the-great-maze', 'The Great Maze', false, 2, '{"category":"Minispel","currency_name":"Eventpoäng","description":"The Great Maze: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[52,53,87,88,353]}'::jsonb),
  ('pokemon-color-match', 'Pokémon Color Match', false, 2, '{"category":"Minispel","currency_name":"Eventpoäng","description":"Pokémon Color Match: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[120,121,302,370,717]}'::jsonb),
  ('number-combination-event', 'Number Combination Event', false, 2, '{"category":"Minispel","currency_name":"Eventpoäng","description":"Number Combination Event: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[63,65,96,102,151]}'::jsonb),
  ('pokemon-spot-the-difference', 'Pokémon Spot the Difference', false, 2, '{"category":"Minispel","currency_name":"Eventpoäng","description":"Pokémon Spot the Difference: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[132,201,352,778,1017]}'::jsonb),
  ('the-ultimate-sorting-game', 'The Ultimate Sorting Game', false, 2, '{"category":"Minispel","currency_name":"Eventpoäng","description":"The Ultimate Sorting Game: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[27,28,50,51,52]}'::jsonb),
  ('pokemon-trivia-show', 'Pokémon Trivia Show', false, 2, '{"category":"Minispel","currency_name":"Eventpoäng","description":"Pokémon Trivia Show: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[63,65,96,122,151]}'::jsonb),
  ('the-perfect-pattern', 'The Perfect Pattern', false, 2, '{"category":"Minispel","currency_name":"Eventpoäng","description":"The Perfect Pattern: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[201,352,774,778,1017]}'::jsonb),
  ('enchanted-forest-festival', 'Enchanted Forest Festival', false, 2, '{"category":"Magiskt","currency_name":"Eventpoäng","description":"Enchanted Forest Festival: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[1,43,44,45,275]}'::jsonb),
  ('the-wizarding-academy', 'The Wizarding Academy', false, 2, '{"category":"Magiskt","currency_name":"Eventpoäng","description":"The Wizarding Academy: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[63,65,122,196,700]}'::jsonb),
  ('potion-master-event', 'Potion Master Event', false, 2, '{"category":"Magiskt","currency_name":"Eventpoäng","description":"Potion Master Event: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[92,93,94,280,281]}'::jsonb),
  ('the-magic-mirror', 'The Magic Mirror', false, 2, '{"category":"Magiskt","currency_name":"Eventpoäng","description":"The Magic Mirror: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[132,351,352,773,778]}'::jsonb),
  ('fairy-tale-festival', 'Fairy Tale Festival', false, 2, '{"category":"Magiskt","currency_name":"Eventpoäng","description":"Fairy Tale Festival: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[35,36,39,40,669]}'::jsonb),
  ('the-lost-spellbook', 'The Lost Spellbook', false, 2, '{"category":"Magiskt","currency_name":"Eventpoäng","description":"The Lost Spellbook: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[79,80,122,605,606]}'::jsonb),
  ('enchanted-castle', 'Enchanted Castle', false, 2, '{"category":"Magiskt","currency_name":"Eventpoäng","description":"Enchanted Castle: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[94,282,354,563,681]}'::jsonb),
  ('magic-showdown', 'Magic Showdown', false, 2, '{"category":"Magiskt","currency_name":"Eventpoäng","description":"Magic Showdown: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[63,65,79,80,700]}'::jsonb),
  ('the-golden-wand', 'The Golden Wand', false, 2, '{"category":"Magiskt","currency_name":"Eventpoäng","description":"The Golden Wand: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[25,26,135,181,385]}'::jsonb),
  ('dream-world-carnival', 'Dream World Carnival', false, 2, '{"category":"Magiskt","currency_name":"Eventpoäng","description":"Dream World Carnival: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[79,80,132,200,282]}'::jsonb),
  ('pokemon-city-builder', 'Pokémon City Builder', false, 2, '{"category":"Byggande","currency_name":"Eventpoäng","description":"Pokémon City Builder: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[95,111,112,208,476]}'::jsonb),
  ('build-a-pokemon-center', 'Build a Pokémon Center', false, 2, '{"category":"Byggande","currency_name":"Eventpoäng","description":"Build a Pokémon Center: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[52,53,113,202,531]}'::jsonb),
  ('pokemon-theme-park', 'Pokémon Theme Park', false, 2, '{"category":"Byggande","currency_name":"Eventpoäng","description":"Pokémon Theme Park: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[25,133,143,300,676]}'::jsonb),
  ('the-great-bridge-project', 'The Great Bridge Project', false, 2, '{"category":"Byggande","currency_name":"Eventpoäng","description":"The Great Bridge Project: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[95,112,208,410,618]}'::jsonb),
  ('pokemon-aquarium-builder', 'Pokémon Aquarium Builder', false, 2, '{"category":"Byggande","currency_name":"Eventpoäng","description":"Pokémon Aquarium Builder: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[7,8,9,130,131]}'::jsonb),
  ('pokemon-museum-builder', 'Pokémon Museum Builder', false, 2, '{"category":"Byggande","currency_name":"Eventpoäng","description":"Pokémon Museum Builder: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[138,139,142,345,347]}'::jsonb),
  ('habitat-restoration', 'Habitat Restoration', false, 2, '{"category":"Byggande","currency_name":"Eventpoäng","description":"Habitat Restoration: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[1,43,69,101,276]}'::jsonb),
  ('the-great-decoration-contest', 'The Great Decoration Contest', false, 2, '{"category":"Byggande","currency_name":"Eventpoäng","description":"The Great Decoration Contest: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[35,39,133,300,676]}'::jsonb),
  ('pokemon-village-festival', 'Pokémon Village Festival', false, 2, '{"category":"Byggande","currency_name":"Eventpoäng","description":"Pokémon Village Festival: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[133,172,173,174,175]}'::jsonb),
  ('community-monument', 'Community Monument', false, 2, '{"category":"Byggande","currency_name":"Eventpoäng","description":"Community Monument: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[95,374,375,376,483]}'::jsonb),
  ('the-100-trainer-challenge', 'The 100 Trainer Challenge', false, 2, '{"category":"Utmaning","currency_name":"Eventpoäng","description":"The 100 Trainer Challenge: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[68,106,107,448,499]}'::jsonb),
  ('mirror-match-event', 'Mirror Match Event', false, 2, '{"category":"Utmaning","currency_name":"Eventpoäng","description":"Mirror Match Event: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[25,133,150,448,800]}'::jsonb),
  ('the-impossible-quiz', 'The Impossible Quiz', false, 2, '{"category":"Utmaning","currency_name":"Eventpoäng","description":"The Impossible Quiz: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[65,96,151,249,250]}'::jsonb),
  ('no-item-challenge', 'No Item Challenge', false, 2, '{"category":"Utmaning","currency_name":"Eventpoäng","description":"No Item Challenge: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[68,94,150,448,800]}'::jsonb),
  ('one-pokemon-cup', 'One Pokémon Cup', false, 2, '{"category":"Utmaning","currency_name":"Eventpoäng","description":"One Pokémon Cup: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[25,133,143,150,448]}'::jsonb),
  ('the-endless-arena', 'The Endless Arena', false, 2, '{"category":"Utmaning","currency_name":"Eventpoäng","description":"The Endless Arena: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[68,94,150,448,800]}'::jsonb),
  ('the-randomizer-cup', 'The Randomizer Cup', false, 2, '{"category":"Utmaning","currency_name":"Eventpoäng","description":"The Randomizer Cup: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[132,201,351,386,773]}'::jsonb),
  ('the-elemental-trials', 'The Elemental Trials', false, 2, '{"category":"Utmaning","currency_name":"Eventpoäng","description":"The Elemental Trials: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[6,9,181,260,382]}'::jsonb),
  ('the-grand-puzzle-boss', 'The Grand Puzzle Boss', false, 2, '{"category":"Utmaning","currency_name":"Eventpoäng","description":"The Grand Puzzle Boss: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[65,96,201,376,800]}'::jsonb),
  ('the-champion-s-challenge', 'The Champion''s Challenge', false, 2, '{"category":"Utmaning","currency_name":"Eventpoäng","description":"The Champion''s Challenge: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[149,150,248,450,721]}'::jsonb),
  ('pokemon-postcard-festival', 'Pokémon Postcard Festival', false, 2, '{"category":"Samlarevent","currency_name":"Eventpoäng","description":"Pokémon Postcard Festival: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[25,133,175,183,700]}'::jsonb),
  ('the-great-stamp-collection', 'The Great Stamp Collection', false, 2, '{"category":"Samlarevent","currency_name":"Eventpoäng","description":"The Great Stamp Collection: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[83,84,85,398,628]}'::jsonb),
  ('pokemon-photography-contest', 'Pokémon Photography Contest', false, 2, '{"category":"Samlarevent","currency_name":"Eventpoäng","description":"Pokémon Photography Contest: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[25,39,133,700,743]}'::jsonb),
  ('the-collector-s-museum', 'The Collector''s Museum', false, 2, '{"category":"Samlarevent","currency_name":"Eventpoäng","description":"The Collector''s Museum: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[138,142,345,408,696]}'::jsonb),
  ('pokemon-trading-card-event', 'Pokémon Trading Card Event', false, 2, '{"category":"Samlarevent","currency_name":"Eventpoäng","description":"Pokémon Trading Card Event: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[25,133,150,384,493]}'::jsonb),
  ('the-golden-ticket-hunt', 'The Golden Ticket Hunt', false, 2, '{"category":"Samlarevent","currency_name":"Eventpoäng","description":"The Golden Ticket Hunt: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[25,52,83,385,649]}'::jsonb),
  ('pokemon-restaurant-week', 'Pokémon Restaurant Week', false, 2, '{"category":"Samlarevent","currency_name":"Eventpoäng","description":"Pokémon Restaurant Week: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[113,441,511,573,829]}'::jsonb),
  ('the-great-delivery-event', 'The Great Delivery Event', false, 2, '{"category":"Samlarevent","currency_name":"Eventpoäng","description":"The Great Delivery Event: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[83,84,85,427,428]}'::jsonb),
  ('pokemon-fashion-designer', 'Pokémon Fashion Designer', false, 2, '{"category":"Samlarevent","currency_name":"Eventpoäng","description":"Pokémon Fashion Designer: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[300,301,676,683,832]}'::jsonb),
  ('the-lost-post-office', 'The Lost Post Office', false, 2, '{"category":"Samlarevent","currency_name":"Eventpoäng","description":"The Lost Post Office: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[83,85,201,427,428]}'::jsonb),
  ('pokemon-multiverse-expo', 'Pokémon Multiverse Expo', false, 2, '{"category":"Megaevent","currency_name":"Eventpoäng","description":"Pokémon Multiverse Expo: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[25,133,150,151,493]}'::jsonb),
  ('the-grand-collection-festival', 'The Grand Collection Festival', false, 2, '{"category":"Megaevent","currency_name":"Eventpoäng","description":"The Grand Collection Festival: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[133,135,196,197,470,471]}'::jsonb),
  ('pokemon-world-records', 'Pokémon World Records', false, 2, '{"category":"Megaevent","currency_name":"Eventpoäng","description":"Pokémon World Records: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[143,149,150,249,250]}'::jsonb),
  ('the-ultimate-treasure-hunt', 'The Ultimate Treasure Hunt', false, 2, '{"category":"Megaevent","currency_name":"Eventpoäng","description":"The Ultimate Treasure Hunt: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[52,53,83,385,777]}'::jsonb),
  ('pokemon-creator-festival', 'Pokémon Creator Festival', false, 2, '{"category":"Megaevent","currency_name":"Eventpoäng","description":"Pokémon Creator Festival: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[25,133,151,385,493]}'::jsonb),
  ('the-great-pokemon-exchange', 'The Great Pokémon Exchange', false, 2, '{"category":"Megaevent","currency_name":"Eventpoäng","description":"The Great Pokémon Exchange: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[132,133,201,700,773]}'::jsonb),
  ('the-24-hour-challenge', 'The 24-Hour Challenge', false, 2, '{"category":"Megaevent","currency_name":"Eventpoäng","description":"The 24-Hour Challenge: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[25,133,150,249,250]}'::jsonb),
  ('pokemon-hall-of-fame', 'Pokémon Hall of Fame', false, 2, '{"category":"Megaevent","currency_name":"Eventpoäng","description":"Pokémon Hall of Fame: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[150,249,250,384,483]}'::jsonb),
  ('the-golden-celebration', 'The Golden Celebration', false, 2, '{"category":"Megaevent","currency_name":"Eventpoäng","description":"The Golden Celebration: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[25,52,83,385,493]}'::jsonb),
  ('the-ultimate-collector-s-event', 'The Ultimate Collector''s Event', false, 2, '{"category":"Megaevent","currency_name":"Eventpoäng","description":"The Ultimate Collector''s Event: kompletta uppdrag, samlingar och Pokémon-belöningar.","pokemon_ids":[25,133,150,151,249,250,384,385,483,493]}'::jsonb)
on conflict (event_key) do update set
  label = excluded.label,
  rate = excluded.rate,
  event_data = case
    when public.game_events.event_data = '{}'::jsonb then excluded.event_data
    else public.game_events.event_data
  end,
  updated_at = now();

update public.game_events event
set event_data = event.event_data || jsonb_build_object(
  'pokemon_ids', case when jsonb_typeof(event.event_data->'pokemon_ids') = 'array'
    then event.event_data->'pokemon_ids' else '[25,133,150]'::jsonb end,
  'quests', case when jsonb_typeof(event.event_data->'quests') = 'array'
    then event.event_data->'quests' else jsonb_build_array(
    jsonb_build_object(
      'id', event.event_key || '-catch',
      'title', 'Fånga 5 eventmöten',
      'action', 'catch',
      'target', 5,
      'reward_pokemon_id', coalesce(event.event_data->'pokemon_ids'->0, '25'::jsonb),
      'badge', event.label || ' Fångare'
    ),
    jsonb_build_object(
      'id', event.event_key || '-correct',
      'title', 'Svara rätt 10 gånger',
      'action', 'correct',
      'target', 10,
      'reward_pokemon_id', coalesce(event.event_data->'pokemon_ids'->1, event.event_data->'pokemon_ids'->0, '133'::jsonb),
      'badge', event.label || ' Räknare'
    ),
    jsonb_build_object(
      'id', event.event_key || '-shiny',
      'title', 'Hitta 1 shiny-Pokémon',
      'action', 'shiny',
      'target', 1,
      'reward_pokemon_id', coalesce(event.event_data->'pokemon_ids'->2, event.event_data->'pokemon_ids'->0, '150'::jsonb),
      'badge', event.label || ' Shinyjägare'
    )
  ) end,
  'shop_items', case when jsonb_typeof(event.event_data->'shop_items') = 'array'
    then event.event_data->'shop_items' else jsonb_build_array(
    jsonb_build_object(
      'id', event.event_key || '-shop-1',
      'pokemon_id', coalesce(event.event_data->'pokemon_ids'->0, '25'::jsonb),
      'cost', 10
    ),
    jsonb_build_object(
      'id', event.event_key || '-shop-2',
      'pokemon_id', coalesce(event.event_data->'pokemon_ids'->1, event.event_data->'pokemon_ids'->0, '133'::jsonb),
      'cost', 20
    ),
    jsonb_build_object(
      'id', event.event_key || '-shop-3',
      'pokemon_id', coalesce(event.event_data->'pokemon_ids'->2, event.event_data->'pokemon_ids'->0, '150'::jsonb),
      'cost', 30
    )
  ) end,
  'currency_name', case when jsonb_typeof(event.event_data->'currency_name') = 'string'
    then event.event_data->'currency_name' else '"Eventpoäng"'::jsonb end,
  'shiny_multiplier', case when event.event_key = 'shiny-weekend'
    then coalesce(nullif(event.event_data->'shiny_multiplier', 'null'::jsonb), '2'::jsonb)
    else event.event_data->'shiny_multiplier' end,
  'size_mode', case
    when event.event_key = 'tiny-pokemon' then coalesce(nullif(event.event_data->'size_mode', 'null'::jsonb), '"tiny"'::jsonb)
    when event.event_key = 'giant-pokemon' then coalesce(nullif(event.event_data->'size_mode', 'null'::jsonb), '"giant"'::jsonb)
    else event.event_data->'size_mode' end,
  'community_goal', case when event.event_key in ('global-catch', 'community-goal')
    then coalesce(nullif(event.event_data->'community_goal', 'null'::jsonb), '10000'::jsonb)
    else event.event_data->'community_goal' end
)
where jsonb_typeof(event.event_data->'quests') is distinct from 'array'
   or jsonb_typeof(event.event_data->'shop_items') is distinct from 'array'
   or jsonb_typeof(event.event_data->'pokemon_ids') is distinct from 'array'
   or jsonb_typeof(event.event_data->'currency_name') is distinct from 'string'
   or (event.event_key = 'shiny-weekend' and event.event_data->'shiny_multiplier' is null)
   or (event.event_key in ('tiny-pokemon', 'giant-pokemon') and event.event_data->'size_mode' is null)
   or (event.event_key in ('global-catch', 'community-goal') and event.event_data->'community_goal' is null);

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

create table if not exists public.game_event_players (
  user_id uuid not null references auth.users(id) on delete cascade,
  event_key text not null references public.game_events(event_key) on delete cascade,
  username text not null,
  points bigint not null default 0 check (points >= 0),
  earned_points bigint not null default 0 check (earned_points >= 0),
  action_counts jsonb not null default '{}'::jsonb,
  claimed_quests jsonb not null default '{}'::jsonb,
  last_daily_login date,
  last_point_at timestamptz not null default 'epoch'::timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, event_key)
);

alter table public.game_event_players
  add column if not exists earned_points bigint not null default 0,
  add column if not exists last_daily_login date;

alter table public.game_event_players enable row level security;
grant select on public.game_event_players to authenticated;

drop policy if exists "Players can read their own event progress" on public.game_event_players;
create policy "Players can read their own event progress"
on public.game_event_players for select to authenticated
using (auth.uid() = user_id);

create or replace function public.award_game_event_actions(p_event_key text, p_actions text[])
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid := auth.uid();
  v_username text;
  v_active boolean;
  v_starts_at timestamptz;
  v_ends_at timestamptz;
  v_action text;
  v_counts jsonb;
  v_points bigint;
  v_claimed jsonb;
  v_last_point_at timestamptz;
begin
  if v_user_id is null then raise exception 'Du måste vara inloggad.'; end if;
  if coalesce(array_length(p_actions, 1), 0) > 4 then raise exception 'För många eventhandlingar.'; end if;
  foreach v_action in array coalesce(p_actions, array[]::text[]) loop
    if v_action not in ('question', 'correct', 'catch', 'shiny', 'battle') then
      raise exception 'Ogiltig eventhandling.';
    end if;
  end loop;

  select active, starts_at, ends_at into v_active, v_starts_at, v_ends_at
  from public.game_events where event_key = p_event_key;
  if not found then return jsonb_build_object('ok', false, 'reason', 'event_not_found'); end if;
  if (v_starts_at is not null or v_ends_at is not null) then
    if (v_starts_at is not null and now() < v_starts_at) or (v_ends_at is not null and now() >= v_ends_at) then
      return jsonb_build_object('ok', false, 'reason', 'event_inactive');
    end if;
  elsif not v_active then
    return jsonb_build_object('ok', false, 'reason', 'event_inactive');
  end if;

  select username into v_username from public.profiles where id = v_user_id;
  v_username := coalesce(v_username, 'Tränare');
  insert into public.game_event_players (user_id, event_key, username)
  values (v_user_id, p_event_key, v_username)
  on conflict (user_id, event_key) do nothing;

  select points, action_counts, claimed_quests, last_point_at
  into v_points, v_counts, v_claimed, v_last_point_at
  from public.game_event_players
  where user_id = v_user_id and event_key = p_event_key
  for update;
  if v_last_point_at >= now() - interval '1 second' then
    return jsonb_build_object('ok', false, 'reason', 'rate_limited');
  end if;
  v_counts := coalesce(v_counts, '{}'::jsonb);
  foreach v_action in array coalesce(p_actions, array[]::text[]) loop
    v_counts := jsonb_set(
      v_counts,
      array[v_action],
      to_jsonb(coalesce((v_counts->>v_action)::bigint, 0) + 1),
      true
    );
  end loop;
  update public.game_event_players
  set points = points + 1, earned_points = earned_points + 1,
      action_counts = v_counts, last_point_at = now(), updated_at = now()
  where user_id = v_user_id and event_key = p_event_key
  returning points, action_counts, claimed_quests into v_points, v_counts, v_claimed;
  return jsonb_build_object('ok', true, 'points', v_points, 'action_counts', v_counts, 'claimed_quests', v_claimed);
end;
$$;

create or replace function public.claim_game_event_quest(p_event_key text, p_quest_id text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid := auth.uid();
  v_quest jsonb;
  v_player public.game_event_players%rowtype;
  v_pokemon_id integer;
begin
  if v_user_id is null then raise exception 'Du måste vara inloggad.'; end if;
  select quest into v_quest
  from public.game_events event
  cross join lateral jsonb_array_elements(coalesce(event.event_data->'quests', '[]'::jsonb)) as quests(quest)
  where event.event_key = p_event_key and quests.quest->>'id' = p_quest_id;
  if v_quest is null then return jsonb_build_object('ok', false, 'reason', 'quest_not_found'); end if;

  select * into v_player from public.game_event_players
  where user_id = v_user_id and event_key = p_event_key for update;
  if not found then return jsonb_build_object('ok', false, 'reason', 'quest_incomplete'); end if;
  if coalesce((v_player.claimed_quests->>p_quest_id)::boolean, false) then
    return jsonb_build_object('ok', false, 'reason', 'already_claimed');
  end if;
  if coalesce((v_player.action_counts->>(v_quest->>'action'))::bigint, 0) < (v_quest->>'target')::bigint then
    return jsonb_build_object('ok', false, 'reason', 'quest_incomplete');
  end if;

  if (v_quest->>'reward_pokemon_id') !~ '^[0-9]{1,4}$' then
    raise exception 'Ogiltig Pokémonbelöning.';
  end if;
  v_pokemon_id := (v_quest->>'reward_pokemon_id')::integer;
  if v_pokemon_id < 1 or v_pokemon_id > 1025 then raise exception 'Ogiltig Pokémonbelöning.'; end if;

  update public.game_event_players
  set claimed_quests = claimed_quests || jsonb_build_object(p_quest_id, true), updated_at = now()
  where user_id = v_user_id and event_key = p_event_key;
  insert into public.player_pokemon (user_id, pokemon_id, is_shiny, quantity)
  values (v_user_id, v_pokemon_id::text, false, 1)
  on conflict (user_id, pokemon_id, is_shiny)
  do update set quantity = public.player_pokemon.quantity + 1;
  insert into public.player_inventory_revisions (user_id)
  values (v_user_id) on conflict (user_id) do update
  set revision = public.player_inventory_revisions.revision + 1, is_initialized = true;
  return jsonb_build_object('ok', true, 'pokemon_id', v_pokemon_id, 'badge', v_quest->>'badge');
end;
$$;

create or replace function public.claim_game_event_daily_login(p_event_key text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid := auth.uid();
  v_username text;
  v_active boolean;
  v_starts_at timestamptz;
  v_ends_at timestamptz;
  v_player public.game_event_players%rowtype;
begin
  if v_user_id is null then raise exception 'Du måste vara inloggad.'; end if;
  if p_event_key <> 'daily-login' then return jsonb_build_object('ok', false, 'reason', 'invalid_event'); end if;
  select active, starts_at, ends_at into v_active, v_starts_at, v_ends_at
  from public.game_events where event_key = p_event_key;
  if not found then return jsonb_build_object('ok', false, 'reason', 'event_not_found'); end if;
  if (v_starts_at is not null or v_ends_at is not null) then
    if (v_starts_at is not null and now() < v_starts_at) or (v_ends_at is not null and now() >= v_ends_at) then
      return jsonb_build_object('ok', false, 'reason', 'event_inactive');
    end if;
  elsif not v_active then
    return jsonb_build_object('ok', false, 'reason', 'event_inactive');
  end if;

  select username into v_username from public.profiles where id = v_user_id;
  insert into public.game_event_players (user_id, event_key, username)
  values (v_user_id, p_event_key, coalesce(v_username, 'Tränare'))
  on conflict (user_id, event_key) do nothing;
  select * into v_player from public.game_event_players
  where user_id = v_user_id and event_key = p_event_key for update;
  if v_player.last_daily_login = current_date then
    return jsonb_build_object('ok', true, 'claimed', false, 'points', v_player.points,
      'action_counts', v_player.action_counts, 'claimed_quests', v_player.claimed_quests);
  end if;
  update public.game_event_players
  set points = points + 1,
      earned_points = earned_points + 1,
      action_counts = jsonb_set(action_counts, '{login}', to_jsonb(coalesce((action_counts->>'login')::bigint, 0) + 1), true),
      last_daily_login = current_date,
      last_point_at = now(),
      updated_at = now()
  where user_id = v_user_id and event_key = p_event_key
  returning * into v_player;
  return jsonb_build_object('ok', true, 'claimed', true, 'points', v_player.points,
    'action_counts', v_player.action_counts, 'claimed_quests', v_player.claimed_quests);
end;
$$;

create or replace function public.purchase_game_event_reward(p_event_key text, p_item_id text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid := auth.uid();
  v_item jsonb;
  v_pokemon_id integer;
  v_cost bigint;
  v_points bigint;
  v_active boolean;
  v_starts_at timestamptz;
  v_ends_at timestamptz;
begin
  if v_user_id is null then raise exception 'Du måste vara inloggad.'; end if;
  select active, starts_at, ends_at into v_active, v_starts_at, v_ends_at
  from public.game_events where event_key = p_event_key;
  if not found then return jsonb_build_object('ok', false, 'reason', 'event_not_found'); end if;
  if (v_starts_at is not null or v_ends_at is not null) then
    if (v_starts_at is not null and now() < v_starts_at) or (v_ends_at is not null and now() >= v_ends_at) then
      return jsonb_build_object('ok', false, 'reason', 'event_inactive');
    end if;
  elsif not v_active then
    return jsonb_build_object('ok', false, 'reason', 'event_inactive');
  end if;
  select item into v_item
  from public.game_events event
  cross join lateral jsonb_array_elements(coalesce(event.event_data->'shop_items', '[]'::jsonb)) as items(item)
  where event.event_key = p_event_key and items.item->>'id' = p_item_id;
  if v_item is null then return jsonb_build_object('ok', false, 'reason', 'item_not_found'); end if;
  if (v_item->>'pokemon_id') !~ '^[0-9]{1,4}$' then raise exception 'Ogiltig Pokémonbelöning.'; end if;
  v_pokemon_id := (v_item->>'pokemon_id')::integer;
  v_cost := (v_item->>'cost')::bigint;
  if v_pokemon_id < 1 or v_pokemon_id > 1025 or v_cost < 1 then raise exception 'Ogiltig butiksvara.'; end if;

  update public.game_event_players
  set points = points - v_cost, updated_at = now()
  where user_id = v_user_id and event_key = p_event_key and points >= v_cost
  returning points into v_points;
  if not found then return jsonb_build_object('ok', false, 'reason', 'not_enough_points'); end if;

  insert into public.player_pokemon (user_id, pokemon_id, is_shiny, quantity)
  values (v_user_id, v_pokemon_id::text, false, 1)
  on conflict (user_id, pokemon_id, is_shiny)
  do update set quantity = public.player_pokemon.quantity + 1;
  insert into public.player_inventory_revisions (user_id)
  values (v_user_id) on conflict (user_id) do update
  set revision = public.player_inventory_revisions.revision + 1, is_initialized = true;
  return jsonb_build_object('ok', true, 'points', v_points, 'pokemon_id', v_pokemon_id);
end;
$$;

create or replace function public.get_game_event_leaderboard(p_event_key text, p_limit integer default 10)
returns table(username text, points bigint)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select players.username, players.points
  from public.game_event_players players
  where players.event_key = p_event_key
  order by players.points desc, players.updated_at asc
  limit greatest(1, least(coalesce(p_limit, 10), 50));
$$;

create or replace function public.get_game_event_total_points(p_event_key text)
returns bigint
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select coalesce(sum(players.earned_points), 0)::bigint
  from public.game_event_players players
  where players.event_key = p_event_key;
$$;

revoke all on function public.award_game_event_actions(text, text[]) from public, anon;
revoke all on function public.claim_game_event_quest(text, text) from public, anon;
revoke all on function public.claim_game_event_daily_login(text) from public, anon;
revoke all on function public.purchase_game_event_reward(text, text) from public, anon;
revoke all on function public.get_game_event_leaderboard(text, integer) from public;
revoke all on function public.get_game_event_total_points(text) from public;
grant execute on function public.award_game_event_actions(text, text[]) to authenticated;
grant execute on function public.claim_game_event_quest(text, text) to authenticated;
grant execute on function public.claim_game_event_daily_login(text) to authenticated;
grant execute on function public.purchase_game_event_reward(text, text) to authenticated;
grant execute on function public.get_game_event_leaderboard(text, integer) to anon, authenticated;
grant execute on function public.get_game_event_total_points(text) to anon, authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('game-event-images', 'game-event-images', true, 5242880, array['image/png', 'image/jpeg', 'image/webp', 'image/gif'])
on conflict (id) do update set
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Event images are publicly readable" on storage.objects;
create policy "Event images are publicly readable"
on storage.objects for select
using (bucket_id = 'game-event-images');

drop policy if exists "Admins can upload event images" on storage.objects;
create policy "Admins can upload event images"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'game-event-images'
  and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('admin', 'owner'))
);

drop policy if exists "Admins can update event images" on storage.objects;
create policy "Admins can update event images"
on storage.objects for update to authenticated
using (
  bucket_id = 'game-event-images'
  and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('admin', 'owner'))
)
with check (
  bucket_id = 'game-event-images'
  and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('admin', 'owner'))
);

drop policy if exists "Admins can delete event images" on storage.objects;
create policy "Admins can delete event images"
on storage.objects for delete to authenticated
using (
  bucket_id = 'game-event-images'
  and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('admin', 'owner'))
);
