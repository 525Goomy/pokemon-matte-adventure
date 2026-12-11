-- Promote the already-created Olle and Lucas Auth accounts.
-- Run in Supabase SQL Editor only after both accounts have signed up.
-- This does not create accounts or set passwords.

do $$
declare
  olle_id uuid;
  lucas_id uuid;
begin
  select id into olle_id
  from auth.users
  where lower(email) = 'olle@pokemonmatte.local';

  select id into lucas_id
  from auth.users
  where lower(email) = 'lucas@pokemonmatte.local';

  if olle_id is null then
    raise exception 'Olle-kontot saknas i Authentication > Users. Skapa kontot i spelet först.';
  end if;
  if lucas_id is null then
    raise exception 'Lucas-kontot saknas i Authentication > Users. Skapa kontot i spelet först.';
  end if;

  insert into public.profiles (id, username, role)
  values
    (olle_id, 'Olle', 'owner'),
    (lucas_id, 'Lucas', 'admin')
  on conflict (id) do update
  set username = excluded.username,
      role = excluded.role;
end;
$$;

select username, role
from public.profiles
where lower(username) in ('olle', 'lucas')
order by lower(username);
