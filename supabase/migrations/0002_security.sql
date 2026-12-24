-- Placeless — Row Level Security + column-level secrecy.
--
-- There is no Supabase auth: a player's identity is the unguessable UUID stored in
-- their browser (a bearer secret). So we cannot use auth.uid() in policies. Instead:
--   * Reads are row-permissive, but the SECRET columns (is_spy, player_uuid, location)
--     are withheld via column GRANTs so they never reach the anon client or realtime.
--   * All writes go through SECURITY DEFINER functions (0003) that authorize on the
--     caller's bearer UUID. Anon has NO direct insert/update/delete.

alter table public.rooms   enable row level security;
alter table public.players enable row level security;
alter table public.votes   enable row level security;
alter table public.events  enable row level security;

-- player_presence is private: only the functions in 0003 touch it. No policy, no grants.
alter table public.player_presence enable row level security;
revoke all on public.player_presence from public, anon, authenticated;

-- Row-level read policies (column secrecy handled by GRANTs below) -------------
drop policy if exists rooms_select   on public.rooms;
drop policy if exists players_select on public.players;
drop policy if exists votes_select   on public.votes;
drop policy if exists events_select  on public.events;

create policy rooms_select   on public.rooms   for select using (true);
create policy players_select on public.players for select using (true);
create policy votes_select   on public.votes   for select using (true);
create policy events_select  on public.events  for select using (true);
-- (intentionally no insert/update/delete policies — writes only via RPCs)

-- Column-level secrecy --------------------------------------------------------
-- players: hide is_spy and player_uuid from the client and from realtime payloads.
revoke select on public.players from anon, authenticated;
grant  select (id, room_code, username, is_host, is_ready, score, wants_vote, joined_at)
       on public.players to anon, authenticated;

-- rooms: hide the secret location. Everything else is safe to read.
revoke select on public.rooms from anon, authenticated;
grant  select (id, room_code, status, timer_duration, round_count, current_round, winner,
               started_at, voting_started_at, created_at, last_activity_at)
       on public.rooms to anon, authenticated;

-- votes & events carry no secrets
grant select on public.votes  to anon, authenticated;
grant select on public.events to anon, authenticated;

-- Away = no heartbeat for more than 90 seconds ---------------------------------
-- 90 seconds sits well above the ~60 second timer throttling browsers apply to background
-- tabs, so someone who only switched tabs isn't away. A player with no heartbeat on record
-- counts as here: they've only just joined.
-- It lives here, not in 0003, because the players_public view below needs it. SECURITY
-- DEFINER so that view (which runs as the caller) can read the private player_presence table
-- without the browser ever being able to.
create or replace function public.player_is_away(p_player_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.player_presence
     where player_id = p_player_id
       and last_seen_at < now() - interval '90 seconds');
$$;

-- The view calls it as the browser's role, so the browser needs EXECUTE on it. It only ever
-- returns true or false.
grant execute on function public.player_is_away(uuid) to anon, authenticated;

-- Convenience views for the client roster (no secret columns) -----------------
-- Drop first: CREATE OR REPLACE can't change a view's column set, and an existing
-- players_public / rooms_public (e.g. from the original dashboard setup) may have a
-- different column list — that raises "cannot drop columns from view" (42P16).
drop view if exists public.players_public;
drop view if exists public.rooms_public;

create view public.players_public as
  select id, room_code, username, is_host, is_ready, score, wants_vote, joined_at,
         public.player_is_away(id) as is_away
  from public.players;

create view public.rooms_public as
  select id, room_code, status, timer_duration, round_count, current_round, winner,
         started_at, voting_started_at, created_at, last_activity_at
  from public.rooms;

-- run the views with the caller's privileges so RLS + column grants apply
alter view public.players_public set (security_invoker = true);
alter view public.rooms_public   set (security_invoker = true);

grant select on public.players_public to anon, authenticated;
grant select on public.rooms_public   to anon, authenticated;
