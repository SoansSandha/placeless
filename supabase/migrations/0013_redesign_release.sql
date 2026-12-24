-- Placeless — the database half of the redesign (v1.4.0): secret votes, four bug fixes, and 28
-- locations instead of 33. Run it after 0001-0004.
--
-- Deploy order: this and the v1.4.0 client go out together.
--   * Before it runs, the new client's room fails: it needs votes_cast and get_my_vote.
--   * After it runs, the v1.2.x client stops updating live. It listens to public.votes on its
--     realtime channel; once votes leaves the publication and can't be read, that channel
--     still joins but delivers no events at all (settings, the round starting, votes). Found
--     on placeless-dev on 2026-12-13. Its Spy also has no way to guess the two new places.
-- So on production, run it at the moment v1.4.0 deploys. There's no script to undo it.
--
-- It can run again safely, and on a database that already has any part of it: placeless-dev
-- got it in pieces, as 0009, 0011 and 0012. A round being played keeps the place it was given;
-- if that's one of the seven old names, a Spy on the new client can't guess it, and the next
-- round picks from the new list.
--
-- 1. Secret votes (decision D3)
-- -----------------------------
-- Anyone could read public.votes, so who voted for whom could be read from the API (and from
-- the realtime feed) while the vote was still open. Seeing where votes land lets later voters
-- pile on, and it shows the Spy who suspects them. Now:
--   * the browser can't read public.votes at all, and it leaves the realtime feed;
--   * rooms_public gains votes_cast: how many votes are in for the current round. A number,
--     never who. cast_vote already updates the room row (_touch), so the room's realtime
--     signal still fires on every vote;
--   * get_my_vote returns the caller's own vote this round, so "You voted for Sam" survives a
--     refresh;
--   * once the round has ended, get_results returns every vote of the round, in the order they
--     were cast, for the one-by-one reveal on the verdict ticket.
--
-- 2. How the round ended, and the Spy's guess
-- -------------------------------------------
-- The verdict is written for the player reading it ("You caught the Spy.", "You got away with
-- it."), so the client needs to know how the round ended. rooms gains:
--   * ended_by: 'vote', 'guess' or 'spy_left', set by whatever ends the round;
--   * spy_guess: the place the Spy guessed, when the round ended on a guess.
-- get_results returns both. A guess was right exactly when the Spy won a round that ended on a
-- guess.
--
-- 3. Bug fixes (docs/known-issues.md)
-- -----------------------------------
-- BUG-21, leaving handed over host with a read-then-write: leave_room read whether the leaving
-- player was host, then promoted the earliest-joined player in a separate step. If that player
-- was leaving at the same moment (friends all leaving after a game), the room was left with no
-- host. Now one guarded UPDATE does the handover, whoever is leaving. It does nothing while the
-- room has a host. Otherwise it picks the earliest-joined player who isn't away (or the
-- earliest-joined of all, if everyone left is away), and passes over anyone whose row is being
-- changed at that moment: they are leaving too, or heartbeat() is handing them host.
--
-- Passing over them also means it never waits for another player's row. heartbeat()'s handover
-- holds the new host's row while it waits for the old host's, so a leaving host that waited for
-- the new host's row would deadlock with it. For the same reason it doesn't take heartbeat()'s
-- per-room lock: tested, and the two deadlocked.
--
-- BUG-22, New game reset roles and scores whatever the room was doing: a stale or repeated
-- press that landed during a round cleared the Spy and everyone's points. Now the players are
-- reset only when the room was.
--
-- BUG-25, the server took a guess during the vote: the game offers the Spy a guess only until a
-- vote starts, and the rules page says so. Now spy_guess refuses one after that. (Make host
-- stays open to the host in any phase: it gives nobody an advantage.)
--
-- BUG-27, a quiet lobby was deleted with players still in it: the hourly cleanup went by the
-- room's last activity, which heartbeats don't touch, so a group that sat in the lobby for an
-- hour lost the room. Now it leaves any room where someone's browser has sent a heartbeat in
-- the last 10 minutes. Heartbeats still don't touch the room itself: that would make every
-- player re-read it every few seconds.
--
-- 4. A shorter list of locations
-- ------------------------------
-- Removed: Embassy, Medieval Tournament, Ocean Liner, Polar Station, Theater. Renamed: Movie
-- Studio is now Movie Theater, and Service Station is now Gas Station. The list must match
-- src/data/locations.js: the Spy can only guess a place on the client's list.
--
-- The whole file runs as one transaction, so if anything stops it, nothing has changed.

begin;

do $$
begin
  if to_regprocedure('public.player_is_away(uuid)') is null
     or to_regprocedure('public._clean_name(text)') is null then
    raise exception '0013 stopped, nothing changed: run 0001 to 0004 first';
  end if;
end;
$$;

-- the result of a round ---------------------------------------------------------------------
alter table public.rooms add column if not exists ended_by text;
alter table public.rooms add column if not exists spy_guess text;

alter table public.rooms drop constraint if exists rooms_ended_by_check;
alter table public.rooms add constraint rooms_ended_by_check
  check (ended_by in ('vote', 'guess', 'spy_left'));

-- the browser can't read votes --------------------------------------------------------------
drop policy if exists votes_select on public.votes;
revoke select on public.votes from anon, authenticated;

-- RLS keeps the feed silent for the browser anyway; dropping the table from the
-- publication stops the database from sending its changes at all.
do $$
begin
  if exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'votes'
  ) then alter publication supabase_realtime drop table public.votes; end if;
end $$;

-- how many votes are in, never who ----------------------------------------------------------
-- SECURITY DEFINER so the rooms_public view (which runs as the caller) can count the votes
-- without the browser being able to read them.
create or replace function public.room_votes_cast(p_room_code text)
returns int language sql stable security definer set search_path = public as $$
  select count(*)::int
    from public.votes v
    join public.rooms r on r.room_code = v.room_code and v.round = r.current_round
   where v.room_code = p_room_code;
$$;

-- same columns as 0002, plus votes_cast at the end
create or replace view public.rooms_public as
  select id, room_code, status, timer_duration, round_count, current_round, winner,
         started_at, voting_started_at, created_at, last_activity_at,
         public.room_votes_cast(room_code) as votes_cast
  from public.rooms;
alter view public.rooms_public set (security_invoker = true);

-- your own vote this round ------------------------------------------------------------------
-- The player uuid is the caller's bearer secret, as in get_my_player: it only ever returns the
-- vote of the player who holds it.
create or replace function public.get_my_vote(p_player_uuid uuid, p_room_code text)
returns uuid language sql stable security definer set search_path = public as $$
  select v.accused_id
    from public.votes v
    join public.rooms r   on r.room_code = v.room_code and v.round = r.current_round
    join public.players p on p.id = v.voter_id
   where v.room_code = upper(trim(p_room_code))
     and p.player_uuid = p_player_uuid;
$$;

-- tally the vote and end the round ----------------------------------------------------------
create or replace function public.resolve_votes(p_room_code text)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_code        text := upper(trim(p_room_code));
  v_round       int;
  v_top         uuid;
  v_top_count   int;
  v_top_ties    int := 0;
  v_spy         uuid;
  v_players_win boolean;
begin
  select current_round into v_round from public.rooms
   where room_code = v_code and status = 'voting' for update;
  if v_round is null then return; end if; -- not in a vote / already resolved

  select id into v_spy from public.players where room_code = v_code and is_spy limit 1;

  select accused_id, cnt into v_top, v_top_count
    from (select accused_id, count(*) cnt from public.votes
          where room_code = v_code and round = v_round group by accused_id) t
   order by cnt desc limit 1;

  if v_top is not null then
    select count(*) into v_top_ties
      from (select accused_id, count(*) cnt from public.votes
            where room_code = v_code and round = v_round group by accused_id) t
     where t.cnt = v_top_count; -- how many accused share the top count (>1 => tie)
  end if;

  -- non-spies win only on a clear (untied) plurality landing on the spy
  v_players_win := (v_top is not null and v_top_ties = 1 and v_top = v_spy);

  if v_players_win then
    -- each non-spy who voted for the spy scores a point
    update public.players set score = score + 1
     where room_code = v_code and id in (
       select voter_id from public.votes
        where room_code = v_code and round = v_round and accused_id = v_spy);
    -- record how the round ended
    update public.rooms set status = 'ended', winner = 'players', last_activity_at = now(),
                            ended_by = 'vote', spy_guess = null
     where room_code = v_code and status = 'voting';
  else
    -- the spy evaded (no votes, a tie, or the wrong target) — the spy scores
    update public.players set score = score + 1 where id = v_spy;
    -- record how the round ended
    update public.rooms set status = 'ended', winner = 'spy', last_activity_at = now(),
                            ended_by = 'vote', spy_guess = null
     where room_code = v_code and status = 'voting';
  end if;

  insert into public.events (room_code, type) values (v_code, 'game_end');
end;
$$;

-- the Spy guesses the location --------------------------------------------------------------
create or replace function public.spy_guess(p_player_uuid uuid, p_room_code text, p_location text)
returns void language plpgsql security definer set search_path = public as $$
declare v_code text := upper(trim(p_room_code)); v_actual text; v_is_spy boolean; v_correct boolean;
begin
  select r.location, p.is_spy into v_actual, v_is_spy
    from public.players p join public.rooms r on r.room_code = p.room_code
   where p.room_code = v_code and p.player_uuid = p_player_uuid;
  if not coalesce(v_is_spy, false) then raise exception 'Only the spy can guess the location'; end if;

  v_correct := lower(trim(p_location)) = lower(trim(v_actual));
  -- status guard: never overwrite a round that already ended (vote / timer)
  -- record how the round ended and the place the Spy named
  -- BUG-25: only until a vote starts
  update public.rooms
     set status = 'ended', winner = case when v_correct then 'spy' else 'players' end,
         last_activity_at = now(), ended_by = 'guess', spy_guess = trim(p_location)
   where room_code = v_code and status = 'playing';
  if found then -- only score / log if this call actually ended the round
    if v_correct then
      update public.players set score = score + 1 where room_code = v_code and is_spy;
    end if;
    insert into public.events (room_code, type, payload)
    values (v_code, 'spy_guess', jsonb_build_object('correct', v_correct));
  elsif exists (select 1 from public.rooms where room_code = v_code and status = 'voting') then
    -- BUG-25: say so, so the client doesn't show the guess as locked in
    raise exception 'The vote has started, so it’s too late to guess';
  end if;
end;
$$;

-- leave the room ----------------------------------------------------------------------------
create or replace function public.leave_room(p_player_uuid uuid, p_room_code text)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_code    text := upper(trim(p_room_code));
  v_was_spy boolean;
begin
  select is_spy into v_was_spy from public.players
   where room_code = v_code and player_uuid = p_player_uuid;

  delete from public.players where room_code = v_code and player_uuid = p_player_uuid;
  insert into public.events (room_code, type) values (v_code, 'player_leave');

  if not exists (select 1 from public.players where room_code = v_code) then
    delete from public.rooms where room_code = v_code;
  else
    -- BUG-21: a single guarded statement that never waits (see the top of this file). Away
    -- players come last: false sorts before true. If every row is busy it promotes nobody,
    -- and promote_host or the next heartbeat fills the seat.
    update public.players set is_host = true
     where id = (select id from public.players where room_code = v_code
                  order by public.player_is_away(id), joined_at asc limit 1
                    for no key update skip locked)
       and is_host = false
       and not exists (select 1 from public.players where room_code = v_code and is_host);

    -- BUG-10: a round can't go on without its spy. The spy forfeits: the players
    -- win and nobody scores, the same as a wrong guess.
    if coalesce(v_was_spy, false) then
      -- record how the round ended
      update public.rooms set status = 'ended', winner = 'players', last_activity_at = now(),
                              ended_by = 'spy_left', spy_guess = null
       where room_code = v_code and status in ('playing', 'voting');
      if found then
        insert into public.events (room_code, type) values (v_code, 'spy_left');
      end if;
    end if;

    -- BUG-08: with one player fewer, a vote request or a vote may now be complete
    perform public._start_vote_if_called(v_code);
    perform public._resolve_if_all_voted(v_code);

    perform public._touch(v_code);
  end if;
end;
$$;

-- host: reset the whole game back to the lobby ----------------------------------------------
create or replace function public.play_again(p_player_uuid uuid, p_room_code text)
returns void language plpgsql security definer set search_path = public as $$
declare v_code text := upper(trim(p_room_code));
begin
  if not exists (select 1 from public.players
                 where room_code = v_code and player_uuid = p_player_uuid and is_host) then
    raise exception 'Only the host can start another game';
  end if;
  update public.rooms
     set status = 'lobby', location = null, winner = null, started_at = null,
         voting_started_at = null, current_round = 1, last_activity_at = now()
   where room_code = v_code and status = 'ended';

  -- Only go on if the reset above actually happened. play_again does nothing to a room
  -- that isn't 'ended' (a double tap, a stale button): clearing votes there would wipe a
  -- live vote, and BUG-22, resetting the players would clear the Spy and the points.
  if not found then return; end if;

  delete from public.votes where room_code = v_code;
  update public.players set is_spy = false, is_ready = false, score = 0, wants_vote = false
   where room_code = v_code;
end;
$$;

-- the result of the round that just ended ---------------------------------------------------
-- New columns, so drop and recreate: CREATE OR REPLACE can't change a function's result
-- columns. The first four are unchanged, so older clients still read them.
-- votes is [{ "voter_id", "accused_id" }] in the order they were cast; it is only returned
-- once the round has ended (status = 'ended').
drop function if exists public.get_results(text);
create function public.get_results(p_room_code text)
returns table (spy_id uuid, spy_username text, location text, winner text,
               ended_by text, spy_guess text, votes jsonb)
language sql security definer set search_path = public as $$
  select p.id, p.username, r.location, r.winner, r.ended_by, r.spy_guess,
         coalesce((
           select jsonb_agg(jsonb_build_object('voter_id', v.voter_id, 'accused_id', v.accused_id)
                            order by v.created_at, v.id)
             from public.votes v
            where v.room_code = r.room_code and v.round = r.current_round
         ), '[]'::jsonb)
  from public.rooms r
  left join public.players p on p.room_code = r.room_code and p.is_spy
  where r.room_code = upper(trim(p_room_code)) and r.status = 'ended';
$$;

-- pick a random location for a round --------------------------------------------------------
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

-- the hourly cleanup ------------------------------------------------------------------------
-- Same name as in 0004, so this replaces the job's command. BUG-27: a room with someone in it
-- stays. 10 minutes, not the 90 seconds that makes a player away: a locked phone can miss
-- heartbeats for a few minutes, and deleting a room can't be undone.
select cron.schedule(
  'cleanup-stale-rooms',
  '0 * * * *',
  $$
    delete from public.rooms r where
        (   (r.status = 'ended'                and r.last_activity_at < now() - interval '2 hours')
         or (r.status = 'lobby'                and r.last_activity_at < now() - interval '1 hour')
         or (r.status in ('playing', 'voting') and r.last_activity_at < now() - interval '4 hours'))
    and not exists (
          select 1
            from public.players p
            join public.player_presence pp on pp.player_id = p.id
           where p.room_code = r.room_code
             and pp.last_seen_at >= now() - interval '10 minutes');
  $$
);

-- grants --------------------------------------------------------------------------------------
-- The rooms view calls room_votes_cast as the browser's role, so the browser needs EXECUTE on
-- it. It only ever returns a count.
grant execute on function public.room_votes_cast(text) to anon, authenticated;
grant execute on function public.get_my_vote(uuid, text) to anon, authenticated;
grant execute on function public.get_results(text) to anon, authenticated;
-- The other functions existed already, and CREATE OR REPLACE keeps their grants.

commit;
