-- Saved game state, safe global AFK setting, free arcade rewards and shop removal.
-- Run once in the Supabase SQL Editor after the existing game-events and trade migrations. Re-running is safe.

-- Permanently disable the old event shop RPC and strip old shop data from events.
drop function if exists public.purchase_game_event_reward(text, text);
update public.game_events
set event_data = event_data - 'shop_items'
where event_data ? 'shop_items';

-- Remove legacy event badge metadata; quests remain ordinary mission progress.
update public.game_events event
set event_data = jsonb_set(
  event.event_data,
  '{quests}',
  coalesce((
    select jsonb_agg(quest - 'badge')
    from jsonb_array_elements(coalesce(event.event_data->'quests', '[]'::jsonb)) as quests(quest)
  ), '[]'::jsonb),
  false
)
where jsonb_typeof(event.event_data->'quests') = 'array';

create table if not exists public.player_game_saves (
  user_id uuid primary key references auth.users(id) on delete cascade,
  save_data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.player_game_saves enable row level security;
grant select, insert, update on public.player_game_saves to authenticated;
drop policy if exists "Players can read their own game save" on public.player_game_saves;
create policy "Players can read their own game save"
on public.player_game_saves for select to authenticated
using (auth.uid() = user_id);
drop policy if exists "Players can insert their own game save" on public.player_game_saves;
create policy "Players can insert their own game save"
on public.player_game_saves for insert to authenticated
with check (auth.uid() = user_id);
drop policy if exists "Players can update their own game save" on public.player_game_saves;
create policy "Players can update their own game save"
on public.player_game_saves for update to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

-- The AFK multiplier is an admin-managed speed setting, capped to prevent extreme values.
create table if not exists public.game_settings (
  setting_key text primary key,
  setting_value numeric not null,
  updated_at timestamptz not null default now()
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
alter table public.game_settings
  drop constraint if exists game_settings_shiny_chance_range;
alter table public.game_settings
  drop constraint if exists game_settings_value_range;
alter table public.game_settings
  add constraint game_settings_value_range check (
    (setting_key = 'shiny_chance' and setting_value between 0 and 100)
    or (setting_key = 'afk_multiplier' and setting_value between 1 and 3)
    or setting_key not in ('shiny_chance', 'afk_multiplier')
  );
insert into public.game_settings (setting_key, setting_value)
values ('afk_multiplier', 2)
on conflict (setting_key) do nothing;

create table if not exists public.player_pokemon (
  user_id uuid not null references auth.users(id) on delete cascade,
  pokemon_id text not null,
  is_shiny boolean not null default false,
  quantity integer not null check (quantity > 0),
  primary key (user_id, pokemon_id, is_shiny)
);

create table if not exists public.player_inventory_revisions (
  user_id uuid primary key references auth.users(id) on delete cascade,
  revision bigint not null default 0,
  is_initialized boolean not null default false
);
alter table public.player_inventory_revisions
  add column if not exists is_initialized boolean not null default false;

create table if not exists public.player_arcade_wallets (
  user_id uuid primary key references auth.users(id) on delete cascade,
  pokecoins integer not null default 0 check (pokecoins >= 0),
  play_date date not null default current_date,
  plays_today integer not null default 0 check (plays_today between 0 and 5),
  updated_at timestamptz not null default now()
);

create table if not exists public.player_arcade_history (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  game_key text not null,
  result_text text not null,
  reward integer not null check (reward >= 0),
  created_at timestamptz not null default now()
);
alter table public.player_arcade_history
  drop constraint if exists player_arcade_history_game_key_check;
alter table public.player_arcade_history
  add constraint player_arcade_history_game_key_check
  check (game_key in ('wheel', 'dice', 'coinflip', 'mystery-card', 'mystery-egg', 'mystery-capsule', 'random-encounter'));
create index if not exists player_arcade_history_user_date_idx
  on public.player_arcade_history (user_id, created_at desc);

alter table public.player_arcade_wallets enable row level security;
alter table public.player_arcade_history enable row level security;
grant select on public.player_arcade_wallets to authenticated;
grant select on public.player_arcade_history to authenticated;

drop policy if exists "Players can read their own arcade wallet" on public.player_arcade_wallets;
create policy "Players can read their own arcade wallet"
on public.player_arcade_wallets for select to authenticated
using (auth.uid() = user_id);
drop policy if exists "Players can read their own arcade history" on public.player_arcade_history;
create policy "Players can read their own arcade history"
on public.player_arcade_history for select to authenticated
using (auth.uid() = user_id);

create or replace function public.get_my_arcade_status()
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid := auth.uid();
  v_wallet public.player_arcade_wallets%rowtype;
  v_history jsonb;
begin
  if v_user_id is null then
    raise exception 'Du måste vara inloggad.';
  end if;

  insert into public.player_arcade_wallets (user_id)
  values (v_user_id)
  on conflict (user_id) do nothing;

  select * into v_wallet
  from public.player_arcade_wallets
  where user_id = v_user_id
  for update;

  if v_wallet.play_date <> current_date then
    update public.player_arcade_wallets
    set play_date = current_date, plays_today = 0, updated_at = now()
    where user_id = v_user_id
    returning * into v_wallet;
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'game_key', recent.game_key,
    'result_text', recent.result_text,
    'reward', recent.reward,
    'created_at', recent.created_at
  ) order by recent.created_at desc), '[]'::jsonb)
  into v_history
  from (
    select game_key, result_text, reward, created_at
    from public.player_arcade_history
    where user_id = v_user_id
    order by created_at desc
    limit 10
  ) recent;

  return jsonb_build_object(
    'balance', v_wallet.pokecoins,
    'plays_today', v_wallet.plays_today,
    'plays_remaining', greatest(0, 5 - v_wallet.plays_today),
    'history', v_history
  );
end;
$$;

create or replace function public.play_free_arcade_game(p_game_key text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid := auth.uid();
  v_wallet public.player_arcade_wallets%rowtype;
  v_roll double precision;
  v_face integer;
  v_pokemon_id integer;
  v_is_shiny boolean := false;
  v_reward integer := 0;
  v_result text := '';
  v_history jsonb;
begin
  if v_user_id is null then
    raise exception 'Du måste vara inloggad.';
  end if;
  if coalesce(p_game_key, '') not in ('wheel', 'dice', 'coinflip', 'mystery-card', 'mystery-egg', 'mystery-capsule', 'random-encounter') then
    raise exception 'Okänt gratisminispel.';
  end if;

  insert into public.player_arcade_wallets (user_id)
  values (v_user_id)
  on conflict (user_id) do nothing;

  select * into v_wallet
  from public.player_arcade_wallets
  where user_id = v_user_id
  for update;

  if v_wallet.play_date <> current_date then
    update public.player_arcade_wallets
    set play_date = current_date, plays_today = 0, updated_at = now()
    where user_id = v_user_id
    returning * into v_wallet;
  end if;

  if v_wallet.plays_today >= 5 then
    return jsonb_build_object(
      'ok', false,
      'reason', 'daily_limit',
      'state', public.get_my_arcade_status()
    );
  end if;

  -- All outcomes are rolled on the database server. The client cannot choose
  -- a result, a reward, or a stake. No currency is ever deducted.
  v_roll := random();
  case p_game_key
    when 'wheel' then
      if v_roll < 0.01 then
        v_reward := 30; v_result := 'Lucky Wheel: storvinst!';
      elsif v_roll < 0.21 then
        v_reward := 8; v_result := 'Lucky Wheel: fin bonus!';
      elsif v_roll < 0.36 then
        v_reward := 3; v_result := 'Lucky Wheel: liten bonus.';
      else
        v_result := 'Lucky Wheel: ingen bonus den här gången.';
      end if;
    when 'dice' then
      v_face := floor(random() * 6)::integer + 1;
      if v_face = 6 then
        v_reward := 15; v_result := 'Dice Roll: du slog en sexa!';
      elsif v_face >= 4 then
        v_reward := 5; v_result := 'Dice Roll: bra kast!';
      else
        v_result := 'Dice Roll: tärningen visar ' || v_face || '.';
      end if;
    when 'coinflip' then
      if v_roll < 0.5 then
        v_reward := 4; v_result := 'Coin Flip: krona!';
      else
        v_result := 'Coin Flip: klave.';
      end if;
    when 'mystery-card' then
      if v_roll < 0.10 then
        v_reward := 20; v_result := 'Mystery Card: sällsynt kort!';
      elsif v_roll < 0.40 then
        v_reward := 5; v_result := 'Mystery Card: bonuskort!';
      else
        v_result := 'Mystery Card: tomt kort.';
      end if;
    when 'mystery-egg' then
      if v_roll < 0.05 then
        v_reward := 30; v_result := 'Mystery Egg: ett gyllene ägg!';
      elsif v_roll < 0.25 then
        v_reward := 8; v_result := 'Mystery Egg: ett fint fynd!';
      else
        v_result := 'Mystery Egg: ägget var tomt.';
      end if;
    when 'mystery-capsule' then
      if v_roll < 0.02 then
        v_reward := 25; v_result := 'Mystery Capsule: sällsynt kapselbonus!';
      elsif v_roll < 0.22 then
        v_reward := 6; v_result := 'Mystery Capsule: liten kapselbonus.';
      else
        v_result := 'Mystery Capsule: kapseln var tom.';
      end if;
    when 'random-encounter' then
      v_pokemon_id := floor(random() * 1025)::integer + 1;
      v_is_shiny := random() < 0.01;
      insert into public.player_pokemon (user_id, pokemon_id, is_shiny, quantity)
      values (v_user_id, v_pokemon_id::text, v_is_shiny, 1)
      on conflict (user_id, pokemon_id, is_shiny)
      do update set quantity = player_pokemon.quantity + 1;
      insert into public.player_inventory_revisions (user_id, is_initialized)
      values (v_user_id, true)
      on conflict (user_id) do update set revision = public.player_inventory_revisions.revision + 1, is_initialized = true;
      v_result := 'Random Encounter: du hittade ' || case when v_is_shiny then 'en shiny ' else 'en ' end || 'Pokémon!';
  end case;

  update public.player_arcade_wallets
  set pokecoins = pokecoins + v_reward,
      plays_today = plays_today + 1,
      updated_at = now()
  where user_id = v_user_id
  returning * into v_wallet;

  insert into public.player_arcade_history (user_id, game_key, result_text, reward)
  values (v_user_id, p_game_key, v_result, v_reward);

  select coalesce(jsonb_agg(jsonb_build_object(
    'game_key', recent.game_key,
    'result_text', recent.result_text,
    'reward', recent.reward,
    'created_at', recent.created_at
  ) order by recent.created_at desc), '[]'::jsonb)
  into v_history
  from (
    select game_key, result_text, reward, created_at
    from public.player_arcade_history
    where user_id = v_user_id
    order by created_at desc
    limit 10
  ) recent;

  return jsonb_build_object(
    'ok', true,
    'result_text', v_result,
    'reward', v_reward,
    'pokemon_id', v_pokemon_id,
    'is_shiny', v_is_shiny,
    'state', jsonb_build_object(
      'balance', v_wallet.pokecoins,
      'plays_today', v_wallet.plays_today,
      'plays_remaining', greatest(0, 5 - v_wallet.plays_today),
      'history', v_history
    )
  );
end;
$$;

revoke all on function public.get_my_arcade_status() from public, anon;
revoke all on function public.play_free_arcade_game(text) from public, anon;
grant execute on function public.get_my_arcade_status() to authenticated;
grant execute on function public.play_free_arcade_game(text) to authenticated;


-- Fixed NPC trades per region. The player sees the exact exchange before confirming.
create table if not exists public.regional_npc_trade_history (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  offer_key text not null,
  region_key text not null,
  offered_pokemon_id text not null,
  received_pokemon_id text not null,
  created_at timestamptz not null default now()
);
create index if not exists regional_npc_trade_history_user_date_idx
  on public.regional_npc_trade_history (user_id, created_at desc);
alter table public.regional_npc_trade_history enable row level security;
grant select on public.regional_npc_trade_history to authenticated;
drop policy if exists "Players can read their own regional NPC trade history" on public.regional_npc_trade_history;
create policy "Players can read their own regional NPC trade history"
on public.regional_npc_trade_history for select to authenticated
using (auth.uid() = user_id);

create or replace function public.perform_region_npc_trade(p_offer_key text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid := auth.uid();
  v_region_key text;
  v_offered_id text;
  v_received_id text;
  v_event_active boolean := false;
  v_starts_at timestamptz;
  v_ends_at timestamptz;
  v_save_data jsonb;
  v_quantity integer;
begin
  if v_user_id is null then
    raise exception 'Du måste vara inloggad.';
  end if;

  -- Client supplies only an offer key. The server owns the actual trade mapping.
  case p_offer_key
    when 'kanto-pidgey-eevee' then v_region_key := 'kanto'; v_offered_id := '16'; v_received_id := '133';
    when 'kanto-meowth-growlithe' then v_region_key := 'kanto'; v_offered_id := '52'; v_received_id := '58';
    when 'kanto-sandshrew-vulpix' then v_region_key := 'kanto'; v_offered_id := '27'; v_received_id := '37';

    when 'johto-hoothoot-togepi' then v_region_key := 'johto'; v_offered_id := '163'; v_received_id := '175';
    when 'johto-mareep-heracross' then v_region_key := 'johto'; v_offered_id := '179'; v_received_id := '214';
    when 'johto-wooper-houndour' then v_region_key := 'johto'; v_offered_id := '194'; v_received_id := '228';

    when 'hoenn-seedot-lotad' then v_region_key := 'hoenn'; v_offered_id := '273'; v_received_id := '270';
    when 'hoenn-surskit-ralts' then v_region_key := 'hoenn'; v_offered_id := '283'; v_received_id := '280';
    when 'hoenn-skitty-duskull' then v_region_key := 'hoenn'; v_offered_id := '300'; v_received_id := '355';

    when 'sinnoh-bidoof-pachirisu' then v_region_key := 'sinnoh'; v_offered_id := '399'; v_received_id := '417';
    when 'sinnoh-shinx-riolu' then v_region_key := 'sinnoh'; v_offered_id := '403'; v_received_id := '447';
    when 'sinnoh-buizel-gible' then v_region_key := 'sinnoh'; v_offered_id := '418'; v_received_id := '443';

    when 'unova-patrat-zorua' then v_region_key := 'unova'; v_offered_id := '504'; v_received_id := '570';
    when 'unova-pidove-axew' then v_region_key := 'unova'; v_offered_id := '519'; v_received_id := '610';
    when 'unova-minccino-litwick' then v_region_key := 'unova'; v_offered_id := '572'; v_received_id := '607';

    when 'kalos-bunnelby-fletchling' then v_region_key := 'kalos'; v_offered_id := '659'; v_received_id := '661';
    when 'kalos-scatterbug-honedge' then v_region_key := 'kalos'; v_offered_id := '664'; v_received_id := '679';
    when 'kalos-skiddo-goomy' then v_region_key := 'kalos'; v_offered_id := '672'; v_received_id := '704';

    when 'alola-grubbin-rockruff' then v_region_key := 'alola'; v_offered_id := '736'; v_received_id := '744';
    when 'alola-yungoos-mimikyu' then v_region_key := 'alola'; v_offered_id := '734'; v_received_id := '778';
    when 'alola-mudbray-mareanie' then v_region_key := 'alola'; v_offered_id := '749'; v_received_id := '747';

    when 'galar-rookidee-yamper' then v_region_key := 'galar'; v_offered_id := '821'; v_received_id := '835';
    when 'galar-wooloo-dreepy' then v_region_key := 'galar'; v_offered_id := '831'; v_received_id := '885';
    when 'galar-nickit-applin' then v_region_key := 'galar'; v_offered_id := '827'; v_received_id := '840';

    when 'paldea-lechonk-pawmi' then v_region_key := 'paldea'; v_offered_id := '915'; v_received_id := '921';
    when 'paldea-tarountula-charcadet' then v_region_key := 'paldea'; v_offered_id := '917'; v_received_id := '935';
    when 'paldea-nacli-tinkatink' then v_region_key := 'paldea'; v_offered_id := '932'; v_received_id := '957';
    else
      raise exception 'Det NPC-bytet finns inte.';
  end case;

  select save_data into v_save_data
  from public.player_game_saves
  where user_id = v_user_id;

  if not (coalesce(v_save_data->'regionalUnlocks', '["kanto"]'::jsonb) ? v_region_key) then
    raise exception 'Du måste låsa upp regionen innan du kan använda dess NPC-byten.';
  end if;

  select active, starts_at, ends_at into v_event_active, v_starts_at, v_ends_at
  from public.game_events
  where event_key = v_region_key;
  if not coalesce(v_event_active, false)
     or (v_starts_at is not null and now() < v_starts_at)
     or (v_ends_at is not null and now() >= v_ends_at) then
    raise exception 'Region-eventet är inte aktivt just nu.';
  end if;

  select quantity into v_quantity
  from public.player_pokemon
  where user_id = v_user_id
    and pokemon_id = v_offered_id
    and is_shiny = false
  for update;

  if coalesce(v_quantity, 0) < 1 then
    raise exception 'Du äger inte Pokémonen som NPC-traden kräver.';
  end if;

  if v_quantity = 1 then
    delete from public.player_pokemon
    where user_id = v_user_id and pokemon_id = v_offered_id and is_shiny = false;
  else
    update public.player_pokemon
    set quantity = quantity - 1
    where user_id = v_user_id and pokemon_id = v_offered_id and is_shiny = false;
  end if;

  insert into public.player_pokemon (user_id, pokemon_id, is_shiny, quantity)
  values (v_user_id, v_received_id, false, 1)
  on conflict (user_id, pokemon_id, is_shiny)
  do update set quantity = player_pokemon.quantity + 1;

  insert into public.player_inventory_revisions (user_id, is_initialized)
  values (v_user_id, true)
  on conflict (user_id)
  do update set revision = player_inventory_revisions.revision + 1, is_initialized = true;

  insert into public.regional_npc_trade_history (
    user_id, offer_key, region_key, offered_pokemon_id, received_pokemon_id
  ) values (v_user_id, p_offer_key, v_region_key, v_offered_id, v_received_id);

  return jsonb_build_object(
    'ok', true,
    'offer_key', p_offer_key,
    'region_key', v_region_key,
    'offered_pokemon_id', v_offered_id,
    'received_pokemon_id', v_received_id
  );
end;
$$;

revoke all on function public.perform_region_npc_trade(text) from public, anon;
grant execute on function public.perform_region_npc_trade(text) to authenticated;
