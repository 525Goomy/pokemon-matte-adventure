-- Account inventory sync and secure, one-for-one Christmas Pokémon trades.
-- Run once in the Supabase SQL Editor. Re-running is safe.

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

create table if not exists public.christmas_trades (
  id bigint generated always as identity primary key,
  sender_id uuid not null references auth.users(id) on delete cascade,
  sender_name text not null,
  recipient_id uuid not null references auth.users(id) on delete cascade,
  recipient_name text not null,
  offered_pokemon_id text not null,
  offered_shiny boolean not null default false,
  requested_pokemon_id text not null,
  requested_shiny boolean not null default false,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined', 'cancelled')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  check (sender_id <> recipient_id)
);

create index if not exists christmas_trades_recipient_status_idx
  on public.christmas_trades (recipient_id, status, created_at desc);
create index if not exists christmas_trades_sender_status_idx
  on public.christmas_trades (sender_id, status, created_at desc);

alter table public.player_pokemon enable row level security;
alter table public.player_inventory_revisions enable row level security;
alter table public.christmas_trades enable row level security;

grant select on public.christmas_trades to authenticated;

drop policy if exists "Players can read their own Christmas trades" on public.christmas_trades;
create policy "Players can read their own Christmas trades"
on public.christmas_trades for select to authenticated
using (auth.uid() = sender_id or auth.uid() = recipient_id);

create or replace function public._pokemon_inventory_json(p_user_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select jsonb_build_object(
    'regular', coalesce((
      select jsonb_object_agg(pokemon_id, quantity)
      from public.player_pokemon
      where user_id = p_user_id and not is_shiny
    ), '{}'::jsonb),
    'shiny', coalesce((
      select jsonb_object_agg(pokemon_id, quantity)
      from public.player_pokemon
      where user_id = p_user_id and is_shiny
    ), '{}'::jsonb)
  );
$$;

create or replace function public.load_my_pokemon_inventory()
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid := auth.uid();
  v_inventory jsonb;
begin
  if v_user_id is null then
    raise exception 'Du måste vara inloggad.';
  end if;

  insert into public.player_inventory_revisions (user_id)
  values (v_user_id)
  on conflict (user_id) do nothing;

  select public._pokemon_inventory_json(v_user_id) into v_inventory;
  return v_inventory || jsonb_build_object(
    'revision', (select revision from public.player_inventory_revisions where user_id = v_user_id),
    'has_inventory', (select is_initialized from public.player_inventory_revisions where user_id = v_user_id)
  );
end;
$$;

create or replace function public.save_my_pokemon_inventory(
  p_regular jsonb,
  p_shiny jsonb,
  p_expected_revision bigint
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid := auth.uid();
  v_revision bigint;
begin
  if v_user_id is null then
    raise exception 'Du måste vara inloggad.';
  end if;

  insert into public.player_inventory_revisions (user_id)
  values (v_user_id)
  on conflict (user_id) do nothing;

  select revision into v_revision
  from public.player_inventory_revisions
  where user_id = v_user_id
  for update;

  if p_expected_revision is distinct from v_revision then
    return public._pokemon_inventory_json(v_user_id) || jsonb_build_object(
      'revision', v_revision,
      'conflict', true,
      'has_inventory', (select is_initialized from public.player_inventory_revisions where user_id = v_user_id)
    );
  end if;

  delete from public.player_pokemon where user_id = v_user_id;

  insert into public.player_pokemon (user_id, pokemon_id, is_shiny, quantity)
  select v_user_id, entry.key, false, entry.value::integer
  from jsonb_each_text(coalesce(p_regular, '{}'::jsonb)) entry
  where length(entry.key) between 1 and 80
    and entry.value ~ '^[0-9]{1,6}$'
    and entry.value::integer > 0;

  insert into public.player_pokemon (user_id, pokemon_id, is_shiny, quantity)
  select v_user_id, entry.key, true, entry.value::integer
  from jsonb_each_text(coalesce(p_shiny, '{}'::jsonb)) entry
  where length(entry.key) between 1 and 80
    and entry.value ~ '^[0-9]{1,6}$'
    and entry.value::integer > 0;

  update public.player_inventory_revisions
  set revision = revision + 1, is_initialized = true
  where user_id = v_user_id
  returning revision into v_revision;

  return public._pokemon_inventory_json(v_user_id) || jsonb_build_object(
    'revision', v_revision,
    'conflict', false,
    'has_inventory', true
  );
end;
$$;

create or replace function public.send_christmas_trade(
  p_recipient_username text,
  p_offered_pokemon_id text,
  p_offered_shiny boolean,
  p_requested_pokemon_id text,
  p_requested_shiny boolean
)
returns bigint
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_sender_id uuid := auth.uid();
  v_sender_name text;
  v_recipient_id uuid;
  v_recipient_name text;
  v_quantity integer;
  v_trade_id bigint;
begin
  if v_sender_id is null then
    raise exception 'Du måste vara inloggad.';
  end if;
  if length(trim(coalesce(p_offered_pokemon_id, ''))) not between 1 and 80
     or length(trim(coalesce(p_requested_pokemon_id, ''))) not between 1 and 80 then
    raise exception 'Välj både en Pokémon att erbjuda och en att önska.';
  end if;

  select username into v_sender_name
  from public.profiles where id = v_sender_id;
  select id, username into v_recipient_id, v_recipient_name
  from public.profiles
  where lower(username) = lower(trim(p_recipient_username))
  limit 1;
  if v_recipient_id is null then
    raise exception 'Tränarnamnet hittades inte.';
  end if;
  if v_recipient_id = v_sender_id then
    raise exception 'Du kan inte skicka ett byte till dig själv.';
  end if;

  select quantity into v_quantity
  from public.player_pokemon
  where user_id = v_sender_id
    and pokemon_id = p_offered_pokemon_id
    and is_shiny = coalesce(p_offered_shiny, false)
  for update;
  if coalesce(v_quantity, 0) < 1 then
    raise exception 'Du äger inte längre den Pokémonen.';
  end if;

  delete from public.player_pokemon
  where user_id = v_sender_id
    and pokemon_id = p_offered_pokemon_id
    and is_shiny = coalesce(p_offered_shiny, false)
    and quantity = 1;
  update public.player_pokemon
  set quantity = quantity - 1
  where user_id = v_sender_id
    and pokemon_id = p_offered_pokemon_id
    and is_shiny = coalesce(p_offered_shiny, false)
    and quantity > 1;

  insert into public.christmas_trades (
    sender_id, sender_name, recipient_id, recipient_name,
    offered_pokemon_id, offered_shiny, requested_pokemon_id, requested_shiny
  ) values (
    v_sender_id, coalesce(v_sender_name, 'Tränare'), v_recipient_id, coalesce(v_recipient_name, 'Tränare'),
    p_offered_pokemon_id, coalesce(p_offered_shiny, false), p_requested_pokemon_id, coalesce(p_requested_shiny, false)
  ) returning id into v_trade_id;

  update public.player_inventory_revisions set revision = revision + 1 where user_id = v_sender_id;
  return v_trade_id;
end;
$$;

create or replace function public.respond_to_christmas_trade(p_trade_id bigint, p_action text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid := auth.uid();
  v_trade public.christmas_trades%rowtype;
  v_quantity integer;
begin
  if v_user_id is null then
    raise exception 'Du måste vara inloggad.';
  end if;
  if p_action not in ('accept', 'decline', 'cancel') then
    raise exception 'Ogiltig byteåtgärd.';
  end if;

  select * into v_trade
  from public.christmas_trades
  where id = p_trade_id
  for update;
  if not found or v_trade.status <> 'pending' then
    raise exception 'Bytesförslaget finns inte längre.';
  end if;

  if p_action = 'cancel' then
    if v_trade.sender_id <> v_user_id then
      raise exception 'Bara den som skickade bytet kan avbryta det.';
    end if;
  elsif v_trade.recipient_id <> v_user_id then
    raise exception 'Bara mottagaren kan svara på det här bytet.';
  end if;

  if p_action = 'accept' then
    select quantity into v_quantity
    from public.player_pokemon
    where user_id = v_user_id
      and pokemon_id = v_trade.requested_pokemon_id
      and is_shiny = v_trade.requested_shiny
    for update;
    if coalesce(v_quantity, 0) < 1 then
      raise exception 'Du äger inte Pokémonen som bytesförslaget frågar efter.';
    end if;

    delete from public.player_pokemon
    where user_id = v_user_id and pokemon_id = v_trade.requested_pokemon_id
      and is_shiny = v_trade.requested_shiny and quantity = 1;
    update public.player_pokemon
    set quantity = quantity - 1
    where user_id = v_user_id and pokemon_id = v_trade.requested_pokemon_id
      and is_shiny = v_trade.requested_shiny and quantity > 1;

    insert into public.player_pokemon as current_pokemon (user_id, pokemon_id, is_shiny, quantity)
    values (v_user_id, v_trade.offered_pokemon_id, v_trade.offered_shiny, 1)
    on conflict (user_id, pokemon_id, is_shiny)
    do update set quantity = current_pokemon.quantity + 1;
    insert into public.player_pokemon as current_pokemon (user_id, pokemon_id, is_shiny, quantity)
    values (v_trade.sender_id, v_trade.requested_pokemon_id, v_trade.requested_shiny, 1)
    on conflict (user_id, pokemon_id, is_shiny)
    do update set quantity = current_pokemon.quantity + 1;

    update public.player_inventory_revisions
    set revision = revision + 1 where user_id in (v_trade.sender_id, v_user_id);
    update public.christmas_trades
    set status = 'accepted', resolved_at = now() where id = p_trade_id;
  else
    insert into public.player_pokemon as current_pokemon (user_id, pokemon_id, is_shiny, quantity)
    values (v_trade.sender_id, v_trade.offered_pokemon_id, v_trade.offered_shiny, 1)
    on conflict (user_id, pokemon_id, is_shiny)
    do update set quantity = current_pokemon.quantity + 1;
    update public.player_inventory_revisions
    set revision = revision + 1 where user_id = v_trade.sender_id;
    update public.christmas_trades
    set status = case when p_action = 'cancel' then 'cancelled' else 'declined' end,
        resolved_at = now()
    where id = p_trade_id;
  end if;

  return jsonb_build_object('status', case
    when p_action = 'accept' then 'accepted'
    when p_action = 'cancel' then 'cancelled'
    else 'declined'
  end);
end;
$$;

revoke all on function public._pokemon_inventory_json(uuid) from public, anon, authenticated;
revoke all on function public.load_my_pokemon_inventory() from public, anon;
revoke all on function public.save_my_pokemon_inventory(jsonb, jsonb, bigint) from public, anon;
revoke all on function public.send_christmas_trade(text, text, boolean, text, boolean) from public, anon;
revoke all on function public.respond_to_christmas_trade(bigint, text) from public, anon;
grant execute on function public.load_my_pokemon_inventory() to authenticated;
grant execute on function public.save_my_pokemon_inventory(jsonb, jsonb, bigint) to authenticated;
grant execute on function public.send_christmas_trade(text, text, boolean, text, boolean) to authenticated;
grant execute on function public.respond_to_christmas_trade(bigint, text) to authenticated;
