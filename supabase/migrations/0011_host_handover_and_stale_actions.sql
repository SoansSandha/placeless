-- Placeless — fix: host handover on leaving, stale New game presses, guesses during the
-- vote, and lobbies deleted with players still in them. Covers BUG-21, BUG-22, BUG-25
-- and BUG-27.
--
-- BUG-21: leaving handed over host with a read-then-write
-- -------------------------------------------------------
-- leave_room read whether the leaving player was host, then promoted the earliest-joined
-- player in a separate step. If that player was leaving at the same moment (friends all
-- leaving after a game), the room was left with no host until a heartbeat or another
-- player's browser filled the seat. The player promoted could also be one who is away.
--
-- Now one guarded UPDATE does the handover, whoever is leaving. It does nothing while the
-- room has a host. Otherwise it picks the earliest-joined player who isn't away (or the
-- earliest-joined of all, if everyone left is away), and passes over anyone whose row is
-- being changed at that moment: they are leaving too, or heartbeat() is handing them host.
--
-- Passing over them also means it never waits for another player's row. heartbeat()'s
-- handover holds the new host's row while it waits for the old host's, so a leaving host
-- that waited for the new host's row would deadlock with it. For the same reason it
-- doesn't take heartbeat()'s per-room lock (0007): tested, and the two deadlocked.
--
-- BUG-22: New game reset roles and scores whatever the room was doing
-- -------------------------------------------------------------------
-- play_again only reset the room if a round had ended, but it reset every player
-- regardless. A stale or repeated New game press that landed during a round cleared the
-- Spy and everyone's points. Now the players are reset only when the room was.
--
-- BUG-25: the server took a guess during the vote
-- -----------------------------------------------
-- The game offers the Spy a guess only until a vote starts, and the rules page says so,
-- but spy_guess also accepted one while the vote was open. Now it refuses. (Make host
-- stays open to the host in any phase, as 0003 intended: it gives nobody an advantage.)
--
-- BUG-27: a quiet lobby was deleted with players still in it
-- ----------------------------------------------------------
-- The hourly cleanup went by the room's last activity, which heartbeats don't touch, so
-- a group that sat in the lobby for an hour lost the room. Now it leaves any room where
-- someone's browser has sent a heartbeat in the last 10 minutes. Heartbeats still don't
-- touch the room itself: that would make every player re-read it every few seconds.
--
-- Deploy order: after 0009. leave_room and spy_guess write the columns 0009 adds, so
-- this stops, with nothing changed, if 0009 hasn't run. On production, run it straight
-- after 0009 at the release. Nothing in the client depends on it.
--
-- Copied from their latest versions and changed only where marked with a bug number:
-- leave_room and spy_guess from 0009, play_again from 0005, the cleanup from 0004.
--
-- The whole file runs as one transaction, so if the check below stops it, nothing has
-- changed.

begin;

do $$
begin
  if not exists (
    select 1 from information_schema.columns
     where table_schema = 'public' and table_name = 'rooms' and column_name = 'ended_by'
  ) then
    raise exception '0011 stopped, nothing changed: run 0009_secret_votes.sql first';
  end if;
end;
$$;

-- leave the room (from 0009) -------------------------------------------------------------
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
      -- VERDICT: record how the round ended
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

-- host: reset the whole game back to the lobby (from 0005) ---------------------------------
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

-- the Spy guesses the location (from 0009) -------------------------------------------------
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
  -- VERDICT: record how the round ended and the place the Spy named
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

-- the hourly cleanup (from 0004) -----------------------------------------------------------
-- Same name, so this replaces the job's command. BUG-27: a room with someone in it stays.
-- 10 minutes, not the 90 seconds that makes a player away: a locked phone can miss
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

-- grants ------------------------------------------------------------------------------------
-- create or replace preserves existing grants; re-stated so this file is also correct
-- when the migrations are run in order against a fresh project.
grant execute on function public.leave_room(uuid, text)      to anon, authenticated;
grant execute on function public.play_again(uuid, text)      to anon, authenticated;
grant execute on function public.spy_guess(uuid, text, text) to anon, authenticated;

commit;
