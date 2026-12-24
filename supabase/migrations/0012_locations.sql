-- Placeless — a shorter list of locations: 33 become 28.
--
-- Removed: Embassy, Medieval Tournament, Ocean Liner, Polar Station, Theater.
-- Renamed: Movie Studio is now Movie Theater, and Service Station is now Gas Station.
--
-- The server picks each round's location from this list, and players see the client's copy
-- (src/data/locations.js). The two must match: the Spy can only guess a place on the
-- client's list, so a place that's only here is a round the Spy can't win by guessing.
--
-- Deploy order: with the client that has the new list. On production, run it at the
-- release, after 0009 and 0011. Run before that, the v1.2.1 client's Spy would have no way
-- to guess Movie Theater or Gas Station. It doesn't depend on any other migration's columns.
--
-- A round already being played keeps the place it was given, since that's stored on the
-- room. If that place is one of the seven old names, a Spy on the new client can't guess it;
-- the next round picks from this list.
--
-- Copied from 0003, changed only in the list.

create or replace function public._random_location()
returns text language sql security definer set search_path = public as $$
  select arr[1 + floor(random() * array_length(arr, 1))::int]
  from (select array[
    'Airport','Bank','Beach','Casino','Cathedral','Circus','Coal Mine','Corporate Party',
    'Cruise Ship','Gas Station','Hospital','Hotel','Jail','Military Base','Movie Theater',
    'Museum','Passenger Train','Pirate Ship','Police Station','Restaurant','School',
    'Space Station','Spa','Sports Stadium','Submarine','Supermarket','University',
    'Vineyard'] as arr) s;
$$;

-- Only the round functions call it, never the browser (as 0003 set).
revoke all on function public._random_location() from public, anon, authenticated;
