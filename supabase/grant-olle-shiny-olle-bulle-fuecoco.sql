-- Give the Olle account one shiny Olle-Bulle-Fuecoco.
-- Run as the postgres role in the Supabase SQL Editor.
-- Safe to re-run: it will not add another copy if Olle already owns one.
-- Requires supabase/christmas-trades.sql to have been run.

do $$
declare
  olle_id uuid;
  olle_count integer;
begin
  select count(*), min(id)
  into olle_count, olle_id
  from public.profiles
  where lower(username) = 'olle';

  if olle_count <> 1 then
    raise exception 'Expected one profile named Olle, found %. Check that the Olle account has been created and promoted.', olle_count;
  end if;

  if to_regclass('public.player_pokemon') is null
     or to_regclass('public.player_inventory_revisions') is null then
    raise exception 'Online inventory tables are missing. Run supabase/christmas-trades.sql first.';
  end if;

  if not exists (
    select 1
    from public.player_pokemon
    where user_id = olle_id
      and pokemon_id = 'olle-bulle-fuecoco'
      and is_shiny
  ) then
    insert into public.player_pokemon (user_id, pokemon_id, is_shiny, quantity)
    values (olle_id, 'olle-bulle-fuecoco', true, 1)
    on conflict (user_id, pokemon_id, is_shiny) do update
    set quantity = public.player_pokemon.quantity + 1;

    insert into public.player_inventory_revisions (user_id, revision, is_initialized)
    values (olle_id, 1, true)
    on conflict (user_id) do update
    set revision = public.player_inventory_revisions.revision + 1,
        is_initialized = true;
  end if;
end;
$$;

select p.username, pp.pokemon_id, pp.is_shiny, pp.quantity
from public.profiles p
join public.player_pokemon pp on pp.user_id = p.id
where lower(p.username) = 'olle'
  and pp.pokemon_id = 'olle-bulle-fuecoco'
  and pp.is_shiny;
