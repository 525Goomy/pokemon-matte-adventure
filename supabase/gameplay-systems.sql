-- Saved game state, safe global AFK setting, and free arcade rewards.
-- Run once in the Supabase SQL Editor. Re-running is safe.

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
  game_key text not null check (game_key in ('wheel', 'dice', 'coinflip', 'mystery-card', 'mystery-egg')),
  result_text text not null,
  reward integer not null check (reward >= 0),
  created_at timestamptz not null default now()
);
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
  v_reward integer := 0;
  v_result text := '';
  v_history jsonb;
begin
  if v_user_id is null then
    raise exception 'Du måste vara inloggad.';
  end if;
  if p_game_key not in ('wheel', 'dice', 'coinflip', 'mystery-card', 'mystery-egg') then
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
