-- Placeless — fix: players who vanish, a spy who leaves, too few players, and
-- room codes that are hard to read out. Covers BUG-08, BUG-10, BUG-11, BUG-17.
--
-- BUG-08: players who closed their tab stayed in the game forever
-- ----------------------------------------------------------------
-- Someone who closes the tab instead of pressing Leave keeps their seat. They
-- still counted toward "half the room wants a vote" and "everyone has voted", so
-- every vote sat out the full 5 minutes unless the host skipped it. They could be
-- dealt the Spy, held their name and a seat, and there was no way to remove them.
--
-- The fix builds on the heartbeat from 0007. A player is AWAY once their browser
-- hasn't sent a heartbeat for more than 90 seconds (the same limit host handover
-- uses). A player with no heartbeat on record yet counts as here, as in 0007.
-- Away players:
--   * don't count toward calling a vote, either way;
--   * aren't waited for once a vote has been open for 30 seconds. The first 30
--     seconds give someone who only switched to another app (often the video call
--     on the same phone) time to come back and vote;
--   * aren't dealt the Spy, and don't count toward the 3 players a round needs;
--   * in the lobby, give up their name and seat if someone else needs them.
-- They keep their seat and score otherwise, and count as here again the moment
-- their browser sends a heartbeat.
--
-- Because someone can become away without anyone pressing anything, heartbeat()
-- now also re-checks both vote rules, so a vote can start or finish on the next
-- heartbeat from anyone still in the room.
--
-- players_public gains an is_away column so the game screen can show who is away
-- and count the same way the server does.
--
-- BUG-10: if the Spy left mid-round, the round had no spy
-- -------------------------------------------------------
-- leave_room now ends the round when the Spy leaves during play or a vote. The
-- Spy forfeits: the players win and nobody scores, the same as a wrong guess.
--
-- BUG-11: Next Round didn't recheck the 3-player minimum
-- -------------------------------------------------------
-- next_round now needs at least 3 players who aren't away, like start_game.
--
-- BUG-17: room codes contained look-alike characters
-- --------------------------------------------------
-- New codes leave out O, 0, I and 1, which get mixed up when read out over voice.
-- Existing rooms keep their codes.
--
-- Deploy order: either order works. A client without the matching change ignores
-- is_away, so its vote counts can read one higher than the server's until it
-- updates. Run this first, then ship the client.
--
-- Every function below that already existed is copied from its latest version
-- and changed only where marked BUG-08/10/11/17: create_room, join_room,
-- call_vote, cast_vote, leave_room from 0003; start_game, next_round from 0006;
-- heartbeat from 0007.

-- away = no heartbeat for more than 90 seconds -----------------------------------
-- SECURITY DEFINER so the players_public view (which runs as the caller) can read
-- the private player_presence table without the client ever being able to.
create or replace function public.player_is_away(p_player_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.player_presence
     where player_id = p_player_id
       and last_seen_at < now() - interval '90 seconds');
$$;

-- roster view: same columns as 0002, plus is_away at the end ----------------------
create or replace view public.players_public as
  select id, room_code, username, is_host, is_ready, score, wants_vote, joined_at,
         public.player_is_away(id) as is_away
  from public.players;
alter view public.players_public set (security_invoker = true);

-- internal: do at least half of the players still here want a vote? -------------
create or replace function public._wants_vote_majority(p_room_code text)
returns boolean language sql stable security definer set search_path = public as $$
  select count(*) filter (where wants_vote) > 0
     and count(*) filter (where wants_vote) * 2 >= count(*) -- integer-safe "at least half"
    from public.players
   where room_code = p_room_code and not public.player_is_away(id);
$$;

-- internal: is a vote under way with nobody left to wait for? -------------------
-- Waited for: every player who hasn't voted, except players who are away once the
-- vote has been open for 30 seconds.
create or replace function public._all_voted(p_room_code text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.rooms
                  where room_code = p_room_code and status = 'voting')
     and not exists (
       select 1
         from public.rooms r
         join public.players p on p.room_code = r.room_code
        where r.room_code = p_room_code
          and not exists (select 1 from public.votes v
                           where v.room_code = r.room_code
                             and v.round = r.current_round
                             and v.voter_id = p.id)
          and (not public.player_is_away(p.id)
               or now() < r.voting_started_at + interval '30 seconds'));
$$;

-- internal: start the vote if enough of the players still here asked for one ------
create or replace function public._start_vote_if_called(p_room_code text)
returns void language plpgsql security definer set search_path = public as $$
begin
  -- an unlocked look first: almost every call (one per heartbeat) stops here
  if not exists (select 1 from public.rooms where room_code = p_room_code and status = 'playing')
     or not public._wants_vote_majority(p_room_code) then
    return;
  end if;

  -- lock the room and look again, so a request withdrawn a moment ago is respected
  perform 1 from public.rooms where room_code = p_room_code and status = 'playing' for update;
  if not found or not public._wants_vote_majority(p_room_code) then return; end if;

  update public.rooms set status = 'voting', voting_started_at = now(), last_activity_at = now()
   where room_code = p_room_code;
  insert into public.events (room_code, type) values (p_room_code, 'accusation');
end;
$$;

-- internal: tally the vote if nobody is left to wait for --------------------------
create or replace function public._resolve_if_all_voted(p_room_code text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public._all_voted(p_room_code) then return; end if; -- unlocked look first
  perform 1 from public.rooms where room_code = p_room_code and status = 'voting' for update;
  if not found or not public._all_voted(p_room_code) then return; end if;
  perform public.resolve_votes(p_room_code); -- idempotent: only acts while voting
end;
$$;

-- create a room and seat the caller as host; returns the new room code ----------
create or replace function public.create_room(p_player_uuid uuid, p_username text)
returns text language plpgsql security definer set search_path = public as $$
declare
  v_code  text;
  -- BUG-17: no O, 0, I or 1, which get mixed up when a code is read out
  v_chars text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_name  text := trim(p_username);
  v_try   int  := 0;
begin
  if char_length(v_name) < 2 or char_length(v_name) > 20 then
    raise exception 'Name must be 2 to 20 characters';
  end if;

  loop
    v_try := v_try + 1;
    v_code := '';
    for i in 1..4 loop
      v_code := v_code || substr(v_chars, 1 + floor(random() * char_length(v_chars))::int, 1);
    end loop;
    begin
      insert into public.rooms (room_code, status) values (v_code, 'lobby');
      exit; -- inserted successfully
    exception when unique_violation then
      if v_try >= 25 then raise exception 'Could not generate a unique room code'; end if;
      -- otherwise loop and try another code
    end;
  end loop;

  insert into public.players (player_uuid, room_code, username, is_host)
  values (p_player_uuid, v_code, v_name, true);

  insert into public.events (room_code, type) values (v_code, 'player_join');
  return v_code;
end;
$$;

-- join an existing lobby; returns the room code --------------------------------
create or replace function public.join_room(p_player_uuid uuid, p_room_code text, p_username text)
returns text language plpgsql security definer set search_path = public as $$
declare
  v_code   text := upper(trim(p_room_code));
  v_name   text := trim(p_username);
  v_status text;
  v_count  int;
begin
  -- lock the room row so concurrent joins can't both pass the capacity check
  select status into v_status from public.rooms where room_code = v_code for update;
  if v_status is null then raise exception 'Room not found'; end if;

  -- Already seated with this UUID (a second tab, a refresh, re-opening the link)?
  -- Never create a second identity and never block them: load them back as-is.
  if exists (select 1 from public.players
             where room_code = v_code and player_uuid = p_player_uuid) then
    return v_code;
  end if;

  -- From here on this is a genuinely new player joining a lobby.
  if char_length(v_name) < 2 or char_length(v_name) > 20 then
    raise exception 'Name must be 2 to 20 characters';
  end if;
  if v_status <> 'lobby' then raise exception 'Game already in progress'; end if;

  -- BUG-08: a name held by someone who is away is free to take. Usually it's the
  -- same person coming back on another device.
  delete from public.players
   where room_code = v_code and lower(username) = lower(v_name) and public.player_is_away(id);

  select count(*) into v_count from public.players where room_code = v_code;
  if v_count >= 15 then
    -- BUG-08: a full room frees the seat of whoever has been away longest
    delete from public.players
     where id = (select p.id
                   from public.players p
                   join public.player_presence pp on pp.player_id = p.id
                  where p.room_code = v_code and public.player_is_away(p.id)
                  order by pp.last_seen_at asc
                  limit 1);
    if not found then raise exception 'This room is full'; end if;
  end if;

  begin
    insert into public.players (player_uuid, room_code, username, is_host)
    values (p_player_uuid, v_code, v_name, false);
    insert into public.events (room_code, type) values (v_code, 'player_join');
  exception when unique_violation then
    -- the only unique constraint reachable now is (room_code, lower(username))
    raise exception 'That name is taken in this room';
  end;

  -- BUG-08: if a player removed above was the host, the earliest-joined player
  -- takes over (guarded: only while the room has no host)
  update public.players set is_host = true
   where id = (select id from public.players where room_code = v_code order by joined_at asc limit 1)
     and is_host = false
     and not exists (select 1 from public.players where room_code = v_code and is_host);

  perform public._touch(v_code);
  return v_code;
end;
$$;

-- host: start a NEW game — assign roles + location and begin round 1 right away -
create or replace function public.start_game(p_player_uuid uuid, p_room_code text)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_code  text := upper(trim(p_room_code));
  v_count int;
  v_spy   uuid;
begin
  if not exists (select 1 from public.players
                 where room_code = v_code and player_uuid = p_player_uuid and is_host) then
    raise exception 'Only the host can start the game';
  end if;
  if not exists (select 1 from public.rooms where room_code = v_code and status = 'lobby') then
    raise exception 'The game has already started';
  end if;
  -- BUG-08: only players who aren't away count toward the 3 needed
  select count(*) into v_count from public.players
   where room_code = v_code and not public.player_is_away(id);
  if v_count < 3 then raise exception 'You need at least 3 players here to start'; end if;

  -- new game: roles + scores reset and the spy assigned in a single UPDATE, so
  -- every player row emits exactly one realtime event (see 0006).
  -- BUG-08: the spy is never someone who is away.
  select id into v_spy from public.players
   where room_code = v_code and not public.player_is_away(id)
   order by random() limit 1;
  update public.players
     set is_spy = (id = v_spy), is_ready = false, score = 0, wants_vote = false
   where room_code = v_code;

  -- A new game restarts at round 1, so any votes still on file would be read as
  -- votes already cast in the coming round — clear them with the rest of the reset.
  delete from public.votes where room_code = v_code;

  -- the round begins immediately (no ready-up step): the clock runs from now
  update public.rooms
     set location = public._random_location(), status = 'playing', current_round = 1,
         started_at = now(), voting_started_at = null, winner = null, last_activity_at = now()
   where room_code = v_code;

  insert into public.events (room_code, type, payload)
  values (v_code, 'game_start', jsonb_build_object('players', v_count, 'round', 1));
end;
$$;

-- host: advance to the next round (keeps scores). Valid only between rounds. ----
create or replace function public.next_round(p_player_uuid uuid, p_room_code text)
returns void language plpgsql security definer set search_path = public as $$
declare v_code text := upper(trim(p_room_code)); v_spy uuid; v_count int;
begin
  if not exists (select 1 from public.players
                 where room_code = v_code and player_uuid = p_player_uuid and is_host) then
    raise exception 'Only the host can start the next round';
  end if;
  if not exists (select 1 from public.rooms
                 where room_code = v_code and status = 'ended' and current_round < round_count) then
    raise exception 'There is no next round to start';
  end if;
  -- BUG-11: a round needs 3 players, the same as starting the game (BUG-08: who aren't away)
  select count(*) into v_count from public.players
   where room_code = v_code and not public.player_is_away(id);
  if v_count < 3 then
    raise exception 'You need at least 3 players here to start the next round';
  end if;

  -- new round: roles reset and the spy assigned in a single UPDATE (see 0006);
  -- scores are kept across rounds. BUG-08: the spy is never someone who is away.
  select id into v_spy from public.players
   where room_code = v_code and not public.player_is_away(id)
   order by random() limit 1;
  update public.players
     set is_spy = (id = v_spy), is_ready = false, wants_vote = false
   where room_code = v_code;

  update public.rooms
     set location = public._random_location(), status = 'playing',
         current_round = current_round + 1, started_at = now(),
         voting_started_at = null, winner = null, last_activity_at = now()
   where room_code = v_code;

  insert into public.events (room_code, type) values (v_code, 'game_start');
end;
$$;

-- anyone can call for a vote; it starts once at least half the room has called ---
create or replace function public.call_vote(p_player_uuid uuid, p_room_code text)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_code   text := upper(trim(p_room_code));
  v_status text;
  v_voter  uuid;
  v_now    boolean;
begin
  -- lock the room so two concurrent calls can't both flip to voting on a stale count
  select status into v_status from public.rooms where room_code = v_code for update;
  if v_status is null then raise exception 'Room not found'; end if;
  if v_status <> 'playing' then return; end if; -- only meaningful mid-round

  select id into v_voter from public.players
   where room_code = v_code and player_uuid = p_player_uuid;
  if v_voter is null then raise exception 'You are not in this room'; end if;

  -- toggle this player's vote request on or off
  update public.players set wants_vote = not wants_vote where id = v_voter
   returning wants_vote into v_now;
  insert into public.events (room_code, type)
  values (v_code, case when v_now then 'vote_called' else 'vote_uncalled' end);
  perform public._touch(v_code);

  -- only a freshly-ON request can cross the threshold; turning OFF never triggers.
  -- BUG-08: the threshold counts only players who aren't away.
  if v_now then
    perform public._start_vote_if_called(v_code);
  end if;
end;
$$;

-- cast one vote; auto-resolves the round once everyone has voted ---------------
create or replace function public.cast_vote(p_player_uuid uuid, p_room_code text, p_accused_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_code  text := upper(trim(p_room_code));
  v_round int;
  v_voter uuid;
begin
  -- lock the room row so concurrent final votes can't both resolve the round
  select current_round into v_round from public.rooms
   where room_code = v_code and status = 'voting' for update;
  if v_round is null then raise exception 'Voting is not active'; end if;

  select id into v_voter from public.players
   where room_code = v_code and player_uuid = p_player_uuid;
  if v_voter is null then raise exception 'You are not in this room'; end if;
  if v_voter = p_accused_id then raise exception 'You cannot vote for yourself'; end if;
  if not exists (select 1 from public.players where id = p_accused_id and room_code = v_code) then
    raise exception 'That player is not in this room';
  end if;

  insert into public.votes (room_code, round, voter_id, accused_id)
  values (v_code, v_round, v_voter, p_accused_id)
  on conflict (room_code, round, voter_id) do nothing; -- one vote per round

  insert into public.events (room_code, type) values (v_code, 'vote_cast');
  perform public._touch(v_code);

  -- everyone has voted: tally and end the round.
  -- BUG-08: after the vote's first 30 seconds, players who are away aren't waited for.
  perform public._resolve_if_all_voted(v_code);
end;
$$;

-- leave the room; deletes the empty room (cascades children). If the player who
-- left was the host and others remain, hand host to the eldest of them so the
-- game can keep going (start / next-round / skip all need a host).
create or replace function public.leave_room(p_player_uuid uuid, p_room_code text)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_code     text := upper(trim(p_room_code));
  v_was_host boolean;
  v_was_spy  boolean;
begin
  select is_host, is_spy into v_was_host, v_was_spy from public.players
   where room_code = v_code and player_uuid = p_player_uuid;

  delete from public.players where room_code = v_code and player_uuid = p_player_uuid;
  insert into public.events (room_code, type) values (v_code, 'player_leave');

  if not exists (select 1 from public.players where room_code = v_code) then
    delete from public.rooms where room_code = v_code;
  else
    if coalesce(v_was_host, false)
       and not exists (select 1 from public.players where room_code = v_code and is_host) then
      update public.players set is_host = true
       where id = (select id from public.players
                   where room_code = v_code order by joined_at asc limit 1);
    end if;

    -- BUG-10: a round can't go on without its spy. The spy forfeits: the players
    -- win and nobody scores, the same as a wrong guess.
    if coalesce(v_was_spy, false) then
      update public.rooms set status = 'ended', winner = 'players', last_activity_at = now()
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

-- heartbeat: presence + host handover (0007), plus the vote re-checks ------------
create or replace function public.heartbeat(p_player_uuid uuid, p_room_code text)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_code      text := upper(trim(p_room_code));
  c_stale     constant interval := interval '90 seconds';
  v_me        uuid;
  v_host      uuid;
  v_host_seen timestamptz;
  v_new       uuid;
begin
  select id into v_me from public.players
   where room_code = v_code and player_uuid = p_player_uuid;
  if v_me is null then return; end if; -- not seated: left, or the room is gone

  insert into public.player_presence (player_id, last_seen_at) values (v_me, now())
  on conflict (player_id) do update set last_seen_at = excluded.last_seen_at;

  -- BUG-08: someone may have become away since anyone last acted, which can
  -- complete a vote request or a vote. Both checks are cheap unless one is met.
  perform public._start_vote_if_called(v_code);
  perform public._resolve_if_all_voted(v_code);

  -- Fast path, taken by almost every call: the host was seen recently, or has no
  -- heartbeat on record (see 0007). No lock.
  select p.id, pp.last_seen_at into v_host, v_host_seen
    from public.players p left join public.player_presence pp on pp.player_id = p.id
   where p.room_code = v_code and p.is_host
   limit 1;
  if v_host is not null and (v_host_seen is null or v_host_seen >= now() - c_stale) then
    return;
  end if;

  -- Slow path: one handover at a time per room. Re-check under the lock, because
  -- another heartbeat may have handed host over while this one waited.
  perform pg_advisory_xact_lock(hashtext('placeless.host_failover:' || v_code));
  select p.id, pp.last_seen_at into v_host, v_host_seen
    from public.players p left join public.player_presence pp on pp.player_id = p.id
   where p.room_code = v_code and p.is_host
   limit 1;
  if v_host is not null and (v_host_seen is null or v_host_seen >= now() - c_stale) then
    return;
  end if;

  -- The earliest-joined player still sending heartbeats (the caller always
  -- qualifies). The row lock keeps them from leaving mid-handover; a player who
  -- is leaving right now is skipped in favour of the next one.
  select p.id into v_new
    from public.players p join public.player_presence pp on pp.player_id = p.id
   where p.room_code = v_code and pp.last_seen_at >= now() - c_stale
   order by p.joined_at asc
   limit 1
     for update of p;
  if v_new is null or v_new = v_host then return; end if;

  -- Demote first: if the silent host is no longer host (transfer_host or
  -- leave_room got there first), the room already has its host, so stop.
  if v_host is not null then
    update public.players set is_host = false where id = v_host and is_host = true;
    if not found then return; end if;
  end if;
  update public.players set is_host = true where id = v_new and is_host = false;

  perform public._touch(v_code);
  insert into public.events (room_code, type, payload)
  values (v_code, 'host_failover', jsonb_build_object('from', v_host, 'to', v_new));
end;
$$;

-- grants ------------------------------------------------------------------------
-- The roster view calls player_is_away as the browser's role, so the browser needs
-- EXECUTE on it. It only ever returns true or false.
grant execute on function public.player_is_away(uuid) to anon, authenticated;
grant select on public.players_public to anon, authenticated;

-- create or replace preserves existing grants; re-stated so this file is also
-- correct when the migrations are run in order against a fresh project.
grant execute on function public.create_room(uuid, text)         to anon, authenticated;
grant execute on function public.join_room(uuid, text, text)     to anon, authenticated;
grant execute on function public.start_game(uuid, text)          to anon, authenticated;
grant execute on function public.next_round(uuid, text)          to anon, authenticated;
grant execute on function public.call_vote(uuid, text)           to anon, authenticated;
grant execute on function public.cast_vote(uuid, text, uuid)     to anon, authenticated;
grant execute on function public.leave_room(uuid, text)          to anon, authenticated;
grant execute on function public.heartbeat(uuid, text)           to anon, authenticated;

-- Internal helpers: new functions are executable by everyone by default (and
-- Supabase also grants the browser roles), so revoke explicitly. They stay
-- callable from the SECURITY DEFINER functions above, which run as the owner.
revoke all on function public._wants_vote_majority(text)  from public, anon, authenticated;
revoke all on function public._all_voted(text)            from public, anon, authenticated;
revoke all on function public._start_vote_if_called(text) from public, anon, authenticated;
revoke all on function public._resolve_if_all_voted(text) from public, anon, authenticated;
