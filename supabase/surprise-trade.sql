-- Random one-for-one online Pokémon trades.
-- Run after supabase/christmas-trades.sql as the postgres role.

create table if not exists public.surprise_trade_queue (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  username text not null,
  offered_pokemon_id text not null,
  offered_shiny boolean not null default false,
  received_pokemon_id text,
  received_shiny boolean,
  partner_username text,
  status text not null default 'waiting' check (status in ('waiting', 'matched', 'cancelled')),
  created_at timestamptz not null default now(),
  matched_at timestamptz,
  check (length(offered_pokemon_id) between 1 and 80),
  check (received_pokemon_id is null or length(received_pokemon_id) between 1 and 80)
);

create unique index if not exists surprise_trade_one_waiting_per_user_idx
  on public.surprise_trade_queue (user_id)
  where status = 'waiting';
create index if not exists surprise_trade_waiting_created_idx
  on public.surprise_trade_queue (created_at, id)
  where status = 'waiting';

alter table public.surprise_trade_queue enable row level security;
grant select on public.surprise_trade_queue to authenticated;

drop policy if exists "Players can read their own surprise trades" on public.surprise_trade_queue;
create policy "Players can read their own surprise trades"
on public.surprise_trade_queue for select to authenticated
using (auth.uid() = user_id);

create or replace function public.join_surprise_trade(
  p_pokemon_id text,
  p_is_shiny boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid := auth.uid();
  v_username text;
  v_partner public.surprise_trade_queue%rowtype;
  v_existing public.surprise_trade_queue%rowtype;
  v_quantity integer;
  v_queue_id bigint;
begin
  if v_user_id is null then
    raise exception 'Logga in för att köa till en Surprise Trade.';
  end if;
  if length(trim(coalesce(p_pokemon_id, ''))) not between 1 and 80 then
    raise exception 'Välj en Pokémon att skicka.';
  end if;

  select username into v_username
  from public.profiles
  where id = v_user_id;
  if v_username is null then
    raise exception 'Din spelarprofil saknas.';
  end if;

  -- Serialize match creation/cancellation so two players cannot be matched twice.
  perform pg_advisory_xact_lock(847261, 1);

  select * into v_existing
  from public.surprise_trade_queue
  where user_id = v_user_id and status = 'waiting'
  limit 1
  for update;
  if found then
    return jsonb_build_object(
      'status', 'waiting',
      'queue_id', v_existing.id,
      'offered_pokemon_id', v_existing.offered_pokemon_id,
      'offered_shiny', v_existing.offered_shiny
    );
  end if;

  insert into public.player_inventory_revisions (user_id)
  values (v_user_id)
  on conflict (user_id) do nothing;

  select * into v_partner
  from public.surprise_trade_queue
  where status = 'waiting' and user_id <> v_user_id
  order by created_at, id
  limit 1
  for update skip locked;

  if v_partner.id is not null then
    insert into public.player_inventory_revisions (user_id)
    values (v_partner.user_id)
    on conflict (user_id) do nothing;

    perform 1
    from public.player_inventory_revisions
    where user_id in (v_user_id, v_partner.user_id)
    order by user_id
    for update;
  else
    perform 1
    from public.player_inventory_revisions
    where user_id = v_user_id
    for update;
  end if;

  select quantity into v_quantity
  from public.player_pokemon
  where user_id = v_user_id
    and pokemon_id = p_pokemon_id
    and is_shiny = coalesce(p_is_shiny, false)
  for update;
  if coalesce(v_quantity, 0) < 1 then
    raise exception 'Du äger inte längre den valda Pokémonen.';
  end if;

  if v_quantity = 1 then
    delete from public.player_pokemon
    where user_id = v_user_id
      and pokemon_id = p_pokemon_id
      and is_shiny = coalesce(p_is_shiny, false);
  else
    update public.player_pokemon
    set quantity = quantity - 1
    where user_id = v_user_id
      and pokemon_id = p_pokemon_id
      and is_shiny = coalesce(p_is_shiny, false);
  end if;

  if v_partner.id is null then
    insert into public.surprise_trade_queue (
      user_id, username, offered_pokemon_id, offered_shiny
    ) values (
      v_user_id, v_username, p_pokemon_id, coalesce(p_is_shiny, false)
    ) returning id into v_queue_id;

    update public.player_inventory_revisions
    set revision = revision + 1, is_initialized = true
    where user_id = v_user_id;

    return jsonb_build_object('status', 'waiting', 'queue_id', v_queue_id);
  end if;

  insert into public.player_pokemon as owned (user_id, pokemon_id, is_shiny, quantity)
  values (v_partner.user_id, p_pokemon_id, coalesce(p_is_shiny, false), 1)
  on conflict (user_id, pokemon_id, is_shiny)
  do update set quantity = owned.quantity + 1;
  insert into public.player_pokemon as owned (user_id, pokemon_id, is_shiny, quantity)
  values (v_user_id, v_partner.offered_pokemon_id, v_partner.offered_shiny, 1)
  on conflict (user_id, pokemon_id, is_shiny)
  do update set quantity = owned.quantity + 1;

  insert into public.surprise_trade_queue (
    user_id, username, offered_pokemon_id, offered_shiny,
    received_pokemon_id, received_shiny, partner_username, status, matched_at
  ) values (
    v_user_id, v_username, p_pokemon_id, coalesce(p_is_shiny, false),
    v_partner.offered_pokemon_id, v_partner.offered_shiny, v_partner.username, 'matched', now()
  ) returning id into v_queue_id;

  update public.surprise_trade_queue
  set received_pokemon_id = p_pokemon_id,
      received_shiny = coalesce(p_is_shiny, false),
      partner_username = v_username,
      status = 'matched',
      matched_at = now()
  where id = v_partner.id;

  update public.player_inventory_revisions
  set revision = revision + 1, is_initialized = true
  where user_id in (v_user_id, v_partner.user_id);

  return jsonb_build_object(
    'status', 'matched',
    'queue_id', v_queue_id,
    'partner_username', v_partner.username,
    'received_pokemon_id', v_partner.offered_pokemon_id,
    'received_shiny', v_partner.offered_shiny
  );
end;
$$;

create or replace function public.cancel_surprise_trade()
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid := auth.uid();
  v_waiting public.surprise_trade_queue%rowtype;
begin
  if v_user_id is null then
    raise exception 'Logga in för att avbryta sökningen.';
  end if;

  perform pg_advisory_xact_lock(847261, 1);

  select * into v_waiting
  from public.surprise_trade_queue
  where user_id = v_user_id and status = 'waiting'
  limit 1
  for update;
  if not found then
    raise exception 'Du har ingen aktiv Surprise Trade-sökning.';
  end if;

  insert into public.player_inventory_revisions (user_id)
  values (v_user_id)
  on conflict (user_id) do nothing;
  perform 1
  from public.player_inventory_revisions
  where user_id = v_user_id
  for update;

  insert into public.player_pokemon as owned (user_id, pokemon_id, is_shiny, quantity)
  values (v_user_id, v_waiting.offered_pokemon_id, v_waiting.offered_shiny, 1)
  on conflict (user_id, pokemon_id, is_shiny)
  do update set quantity = owned.quantity + 1;

  update public.surprise_trade_queue
  set status = 'cancelled'
  where id = v_waiting.id;
  update public.player_inventory_revisions
  set revision = revision + 1, is_initialized = true
  where user_id = v_user_id;

  return jsonb_build_object('status', 'cancelled');
end;
$$;

revoke all on function public.join_surprise_trade(text, boolean) from public, anon;
revoke all on function public.cancel_surprise_trade() from public, anon;
grant execute on function public.join_surprise_trade(text, boolean) to authenticated;
grant execute on function public.cancel_surprise_trade() to authenticated;
