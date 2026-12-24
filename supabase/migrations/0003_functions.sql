-- Placeless — game logic as SECURITY DEFINER functions.
-- Every mutation lives here. Each authorizes on the caller's bearer UUID
-- (p_player_uuid) and bypasses RLS by design. All pin search_path to public.
--
-- Rules that several functions share. BUG numbers are in docs/known-issues.md.
--
-- Roles are dealt in ONE update. players is in the realtime feed. Resetting everyone and then
-- marking the Spy in a second statement sent one extra event, for the Spy's row only, and the
-- row's id is in it, so anyone watching the socket could tell who the Spy was. Setting
-- is_spy = (id = v_spy) for the whole room gives every row the same single event.
--
-- Votes go when a game goes back to round 1. They're only ever read for the current round, so
-- the last game's round 1 votes would count as votes already cast in the new game's round 1.
--
-- Away players (BUG-08): closing the tab without pressing Leave keeps your seat. Away players
-- (player_is_away, in 0002):
--   * don't count toward calling a vote, either way;
--   * aren't waited for once a vote has been open for 30 seconds. The first 30 seconds give
--     someone who only switched to another app (often the video call on the same phone) time
--     to come back and vote;
--   * aren't dealt the Spy, and don't count toward the 3 players a round needs;
--   * in the lobby, give up their name and seat if someone else needs them.
-- They keep their seat and score otherwise, and count as here again on their next heartbeat.
-- Someone can become away without anyone pressing anything, so heartbeat() re-checks both
-- vote rules too.
--
-- The whole file runs as one transaction, so if the check below stops it, nothing has changed.

begin;

-- _clean_name's [[:alnum:]] follows the database's character type. On a database whose
-- regular expressions only know ASCII letters, the letter-or-number check would turn
-- away names like 王芳, Đức or Наташа, so stop before changing anything.
do $$
begin
  if not ('王' ~ '[[:alnum:]]' and 'Đ' ~ '[[:alnum:]]' and 'я' ~ '[[:alnum:]]'
          and 'ن' ~ '[[:alnum:]]' and 'क' ~ '[[:alnum:]]' and '김' ~ '[[:alnum:]]') then
    raise exception '0003 stopped, nothing changed: this database''s regular expressions don''t count non-Latin letters as letters, so the name check would refuse names like 王芳';
  end if;
end;
$$;

-- ============================================================ internal helpers ===========

-- bump a room's activity clock (keeps the cleanup job from reaping it) ----------
create or replace function public._touch(p_room_code text)
returns void language sql security definer set search_path = public as $$
  update public.rooms set last_activity_at = now() where room_code = p_room_code;
$$;

-- pick a random location for a round. The list must match src/data/locations.js: the Spy can
-- only guess a place on the client's list ---------------------------------------
create or replace function public._random_location()
returns text language sql security definer set search_path = public as $$
  select arr[1 + floor(random() * array_length(arr, 1))::int]
  from (select array[
    'Space Station','Pirate Ship','Hospital','Casino','Beach','Police Station','School',
    'Supermarket','Movie Studio','Military Base','Passenger Train','Cruise Ship','Restaurant',
    'Bank','Hotel','Airport','Museum','Theater','Circus','Embassy','Submarine','Cathedral','Spa',
    'Polar Station','Ocean Liner','Service Station','University','Corporate Party','Jail',
    'Medieval Tournament','Coal Mine','Vineyard','Sports Stadium'] as arr) s;
$$;

-- a player's name as the room will show it, or an error saying why not ----------
-- Without this a room could hold names that print as nothing, names that look exactly like
-- someone else's, and a player called "You", which is what the game calls each player ("You
-- voted for Sam"). The client (useRoom.js: normaliseName and nameError) applies the same
-- rules before it sends anything.
-- What it drops includes the Hangul fillers, which Unicode counts as letters but print as
-- nothing, and the direction controls that can flip the text around a name.
create or replace function public._clean_name(p_username text)
returns text language plpgsql set search_path = public as $$
declare
  -- invisible characters and the direction controls; the client drops the same set
  v_dropped text := U&'[\00AD\200B\2060\FEFF\115F\1160\3164\FFA0\202A-\202E\2066-\2069]';
  -- every character JavaScript's \s matches (bar U+FEFF, dropped above), so the
  -- client and the server collapse the same spaces
  v_spaces  text := U&'[\0009-\000D\0020\00A0\1680\2000-\200A\2028\2029\202F\205F\3000]+';
  v_name    text;
begin
  v_name := regexp_replace(coalesce(p_username, ''), v_dropped, '', 'g');
  v_name := btrim(regexp_replace(v_name, v_spaces, ' ', 'g'));

  if char_length(v_name) < 2 or char_length(v_name) > 20 then
    raise exception 'Name must be 2 to 20 characters';
  end if;
  if v_name !~ '[[:alnum:]]' then
    raise exception 'A name needs a letter or number';
  end if;
  if lower(v_name) = 'you' then
    raise exception 'That name is reserved';
  end if;

  return v_name;
end;
$$;

-- do at least half of the players still here want a vote? -----------------------
create or replace function public._wants_vote_majority(p_room_code text)
returns boolean language sql stable security definer set search_path = public as $$
  select count(*) filter (where wants_vote) > 0
     and count(*) filter (where wants_vote) * 2 >= count(*) -- integer-safe "at least half"
    from public.players
   where room_code = p_room_code and not public.player_is_away(id);
$$;

-- is a vote under way with nobody left to wait for? -----------------------------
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

-- start the vote if enough of the players still here asked for one --------------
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

-- tally the vote if nobody is left to wait for ----------------------------------
create or replace function public._resolve_if_all_voted(p_room_code text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public._all_voted(p_room_code) then return; end if; -- unlocked look first
  perform 1 from public.rooms where room_code = p_room_code and status = 'voting' for update;
  if not found or not public._all_voted(p_room_code) then return; end if;
  perform public.resolve_votes(p_room_code); -- idempotent: only acts while voting
end;
$$;

-- ============================================================ rooms and seats ============

-- create a room and seat the caller as host; returns the new room code ----------
create or replace function public.create_room(p_player_uuid uuid, p_username text)
returns text language plpgsql security definer set search_path = public as $$
declare
  v_code  text;
  -- BUG-17: no O, 0, I or 1, which get mixed up when a code is read out
  v_chars text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_name  text;
  v_try   int  := 0;
begin
  v_name := public._clean_name(p_username); -- raises if the name won't do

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
  v_name   text;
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
  v_name := public._clean_name(p_username); -- raises if the name won't do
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

-- the caller's OWN row, including their private role + the location if eligible -
create or replace function public.get_my_player(p_player_uuid uuid, p_room_code text)
returns table (id uuid, username text, is_host boolean, is_ready boolean,
               is_spy boolean, location text)
language plpgsql security definer set search_path = public as $$
declare v_code text := upper(trim(p_room_code));
begin
  return query
    select p.id, p.username, p.is_host, p.is_ready, p.is_spy,
           case
             when p.is_spy then null                                   -- the spy never learns it
             when r.status in ('playing', 'voting', 'ended') then r.location
             else null
           end as location
    from public.players p
    join public.rooms r on r.room_code = p.room_code
    where p.room_code = v_code and p.player_uuid = p_player_uuid;
end;
$$;

-- current database time, so the client can correct for any local clock skew and
-- count down in sync with the server (whose expiry gates use the same now()) ----
create or replace function public.server_time()
returns timestamptz language sql stable set search_path = public as $$
  select now();
$$;

-- ============================================================ the game ===================

-- host: set the round length (lobby only) --------------------------------------
create or replace function public.set_timer(p_player_uuid uuid, p_room_code text, p_minutes int)
returns void language plpgsql security definer set search_path = public as $$
declare v_code text := upper(trim(p_room_code));
begin
  if p_minutes < 3 or p_minutes > 15 then raise exception 'Timer must be 3 to 15 minutes'; end if;
  if not exists (select 1 from public.players
                 where room_code = v_code and player_uuid = p_player_uuid and is_host) then
    raise exception 'Only the host can change the timer';
  end if;
  update public.rooms
     set timer_duration = p_minutes, last_activity_at = now()
   where room_code = v_code and status = 'lobby';
end;
$$;

-- host: set how many rounds the game lasts (lobby only) ------------------------
create or replace function public.set_rounds(p_player_uuid uuid, p_room_code text, p_count int)
returns void language plpgsql security definer set search_path = public as $$
declare v_code text := upper(trim(p_room_code));
begin
  if p_count < 1 or p_count > 10 then raise exception 'A game must be 1 to 10 rounds'; end if;
  if not exists (select 1 from public.players
                 where room_code = v_code and player_uuid = p_player_uuid and is_host) then
    raise exception 'Only the host can change the round count';
  end if;
  update public.rooms
     set round_count = p_count, last_activity_at = now()
   where room_code = v_code and status = 'lobby';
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
  -- every player row emits exactly one realtime event (see the top of this file).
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

  -- new round: roles reset and the spy assigned in a single UPDATE (see the top of this file);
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

-- host: reset the whole game back to the lobby (new game, scores cleared) -------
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

  -- Only clear votes if the reset above actually happened. play_again is a no-op
  -- on a room that isn't 'ended' (a double-tap, a stale button), and an
  -- unguarded delete there would wipe a live round's votes.
  if found then
    delete from public.votes where room_code = v_code;
  end if;

  update public.players set is_spy = false, is_ready = false, score = 0, wants_vote = false where room_code = v_code;
end;
$$;

-- the round clock ran out — any client may call this; only fires if truly
-- expired (server-time-gated). Instead of auto-ending, it kicks off the vote so
-- players still get their chance to catch the spy. If they then fail to (no/tie
-- votes), resolve_votes awards the spy the round, as before.
create or replace function public.expire_timer(p_room_code text)
returns void language plpgsql security definer set search_path = public as $$
declare v_code text := upper(trim(p_room_code));
begin
  -- 2s grace absorbs client/server clock jitter so a client that hits 00:00 a
  -- hair early still triggers the transition on its first call (not after a retry)
  update public.rooms
     set status = 'voting', voting_started_at = now(), last_activity_at = now()
   where room_code = v_code and status = 'playing' and started_at is not null
     and now() >= started_at + make_interval(mins => timer_duration) - interval '2 seconds';
  if found then
    insert into public.events (room_code, type) values (v_code, 'timer_end');
  end if;
end;
$$;

-- the spy guesses the location; correct => spy scores + wins, wrong => no points -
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
  update public.rooms
     set status = 'ended', winner = case when v_correct then 'spy' else 'players' end,
         last_activity_at = now()
   where room_code = v_code and status in ('playing', 'voting');
  if found then -- only score / log if this call actually ended the round
    if v_correct then
      update public.players set score = score + 1 where room_code = v_code and is_spy;
    end if;
    insert into public.events (room_code, type, payload)
    values (v_code, 'spy_guess', jsonb_build_object('correct', v_correct));
  end if;
end;
$$;

-- results for the round-end / game-over screen (spy + location + winner) -------
create or replace function public.get_results(p_room_code text)
returns table (spy_id uuid, spy_username text, location text, winner text)
language sql security definer set search_path = public as $$
  select p.id, p.username, r.location, r.winner
  from public.rooms r
  left join public.players p on p.room_code = r.room_code and p.is_spy
  where r.room_code = upper(trim(p_room_code)) and r.status = 'ended';
$$;

-- ============================================================ the vote ===================

-- any player can toggle their vote request on/off; the vote starts once at least
-- HALF the players still here have it on ----------------------------------------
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

-- resolve the current voting round + award points. Called when everyone has
-- voted (cast_vote), when the vote timer expires, or when the host skips an AFK
-- player. Idempotent: it locks the room row and only acts while status='voting'.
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
    update public.rooms set status = 'ended', winner = 'players', last_activity_at = now()
     where room_code = v_code and status = 'voting';
  else
    -- the spy evaded (no votes, a tie, or the wrong target) — the spy scores
    update public.players set score = score + 1 where id = v_spy;
    update public.rooms set status = 'ended', winner = 'spy', last_activity_at = now()
     where room_code = v_code and status = 'voting';
  end if;

  insert into public.events (room_code, type) values (v_code, 'game_end');
end;
$$;

-- vote timer ran out — any client may call this on its local 5-minute countdown,
-- but it only resolves once the window has genuinely elapsed (server clock), so it
-- can't be abused to end a vote early.
create or replace function public.expire_vote(p_room_code text)
returns void language plpgsql security definer set search_path = public as $$
declare v_code text := upper(trim(p_room_code));
begin
  if exists (select 1 from public.rooms
             where room_code = v_code and status = 'voting'
               and voting_started_at is not null
               and now() >= voting_started_at + interval '5 minutes' - interval '2 seconds') then
    perform public.resolve_votes(v_code);
  end if;
end;
$$;

-- host force-resolves the vote with whatever is in (e.g. a player is AFK)
create or replace function public.skip_vote(p_player_uuid uuid, p_room_code text)
returns void language plpgsql security definer set search_path = public as $$
declare v_code text := upper(trim(p_room_code));
begin
  if not exists (select 1 from public.players
                 where room_code = v_code and player_uuid = p_player_uuid and is_host) then
    raise exception 'Only the host can skip the vote';
  end if;
  perform public.resolve_votes(v_code);
end;
$$;

-- ============================================================ the host ===================

-- promote the eldest remaining player to host, only if the room has no host -----
create or replace function public.promote_host(p_player_uuid uuid, p_room_code text)
returns void language plpgsql security definer set search_path = public as $$
declare v_code text := upper(trim(p_room_code));
begin
  if not exists (select 1 from public.players where room_code = v_code and player_uuid = p_player_uuid) then
    raise exception 'You are not in this room';
  end if;
  update public.players set is_host = true
   where id = (select id from public.players where room_code = v_code order by joined_at asc limit 1)
     and not exists (select 1 from public.players where room_code = v_code and is_host = true);
end;
$$;

-- host hands the crown to another player, at any phase of the game. The whole
-- function is one transaction: if the target is invalid we RAISE, which rolls
-- back the demote too, so the room never ends up with no host.
create or replace function public.transfer_host(p_player_uuid uuid, p_room_code text, p_target_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_code    text := upper(trim(p_room_code));
  v_demoted int;
begin
  -- demote the caller ONLY if they really are the current host (single-statement
  -- guard — no read-then-write race)
  update public.players set is_host = false
   where room_code = v_code and player_uuid = p_player_uuid and is_host = true;
  get diagnostics v_demoted = row_count;
  if v_demoted = 0 then raise exception 'Only the host can pass host to someone else'; end if;

  -- the target must be a real member of this room. Raising here rolls back the
  -- demote above (single transaction), so the room is never left hostless.
  if not exists (select 1 from public.players where room_code = v_code and id = p_target_id) then
    raise exception 'That player is not in this room';
  end if;

  -- promote with the documented WHERE is_host = false host-promotion guard
  update public.players set is_host = true
   where room_code = v_code and id = p_target_id and is_host = false;

  perform public._touch(v_code);
  insert into public.events (room_code, type) values (v_code, 'host_transfer');
end;
$$;

-- every seated browser calls this about every 20 seconds: it records them as here, re-checks
-- both vote rules, and hands host over when the host has gone quiet --------------
-- A host who closes the tab, loses signal or whose phone dies still has a players row, so
-- without this nobody could start the game, start the next round or skip a stuck vote. After
-- 90 seconds of silence, host goes to the earliest-joined player still sending heartbeats.
-- A host with no heartbeat on record counts as present (the moment between joining and the
-- first heartbeat).
--
-- Concurrency: a handover takes a per-room advisory lock, so two heartbeats that arrive
-- together can't both hand host over. The demote and promote are guarded (is_host = true /
-- is_host = false), so a transfer_host or leave_room landing at the same moment can't leave
-- the room with two hosts.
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
  -- heartbeat on record (see above). No lock.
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

-- ============================================================ grants =====================

-- expose the player-facing RPCs to the browser client --------------------------
grant execute on function public.create_room(uuid, text)              to anon, authenticated;
grant execute on function public.join_room(uuid, text, text)          to anon, authenticated;
grant execute on function public.get_my_player(uuid, text)            to anon, authenticated;
grant execute on function public.server_time()                        to anon, authenticated;
grant execute on function public.set_timer(uuid, text, int)           to anon, authenticated;
grant execute on function public.set_rounds(uuid, text, int)          to anon, authenticated;
grant execute on function public.start_game(uuid, text)               to anon, authenticated;
grant execute on function public.next_round(uuid, text)               to anon, authenticated;
grant execute on function public.call_vote(uuid, text)                to anon, authenticated;
grant execute on function public.expire_vote(text)                    to anon, authenticated;
grant execute on function public.skip_vote(uuid, text)                to anon, authenticated;
grant execute on function public.cast_vote(uuid, text, uuid)          to anon, authenticated;
grant execute on function public.spy_guess(uuid, text, text)          to anon, authenticated;
grant execute on function public.expire_timer(text)                   to anon, authenticated;
grant execute on function public.promote_host(uuid, text)             to anon, authenticated;
grant execute on function public.transfer_host(uuid, text, uuid)      to anon, authenticated;
grant execute on function public.get_results(text)                    to anon, authenticated;
grant execute on function public.play_again(uuid, text)               to anon, authenticated;
grant execute on function public.leave_room(uuid, text)               to anon, authenticated;
grant execute on function public.heartbeat(uuid, text)                to anon, authenticated;

-- Internal-only helpers. PostgreSQL grants EXECUTE to PUBLIC by default when a
-- function is created (and Supabase also grants the browser roles), which PostgREST
-- would expose to anon — so simply not listing them above is NOT enough. Revoke that
-- default grant; they remain callable from inside the SECURITY DEFINER functions
-- (which run as the owner).
revoke all on function public._touch(text)                from public, anon, authenticated;
revoke all on function public._random_location()          from public, anon, authenticated;
revoke all on function public._clean_name(text)           from public, anon, authenticated;
revoke all on function public._wants_vote_majority(text)  from public, anon, authenticated;
revoke all on function public._all_voted(text)            from public, anon, authenticated;
revoke all on function public._start_vote_if_called(text) from public, anon, authenticated;
revoke all on function public._resolve_if_all_voted(text) from public, anon, authenticated;
revoke all on function public.resolve_votes(text)         from public, anon, authenticated;

commit;
