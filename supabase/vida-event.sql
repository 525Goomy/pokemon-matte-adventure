-- Add Vida Event to an already-created game_events table.
-- Safe to run once; does not overwrite existing active state or rate.
insert into public.game_events (event_key, label, active, rate)
values ('vida', 'Vida Event', false, 2)
on conflict (event_key) do nothing;
