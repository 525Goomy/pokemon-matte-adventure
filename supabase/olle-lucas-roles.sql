-- Promote the already-created Olle and Lucas accounts.
-- Run in Supabase SQL Editor only after both accounts have signed up.
-- This does not create accounts or set passwords.

do $$
declare
  olle_matches integer;
  lucas_matches integer;
begin
  select count(*) into olle_matches
  from public.profiles
  where lower(username) = lower('Olle');

  select count(*) into lucas_matches
  from public.profiles
  where lower(username) = lower('Lucas');

  if olle_matches <> 1 then
    raise exception 'Expected one profile named Olle, found %. Create/sign into the Olle account first.', olle_matches;
  end if;
  if lucas_matches <> 1 then
    raise exception 'Expected one profile named Lucas, found %. Create/sign into the Lucas account first.', lucas_matches;
  end if;

  update public.profiles set role = 'owner'
  where lower(username) = lower('Olle');

  update public.profiles set role = 'admin'
  where lower(username) = lower('Lucas');
end;
$$;
