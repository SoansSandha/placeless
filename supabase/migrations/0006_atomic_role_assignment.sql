-- Placeless — fix: assign the spy in the same UPDATE that resets every player.
--
-- The bug
-- -------
-- start_game and next_round assigned roles in two statements: one UPDATE reset
-- every player in the room, then a second UPDATE set is_spy = true on a single
-- row. players is in the realtime publication, so the second statement sent
-- every subscriber one extra change event, for the spy's row only. is_spy
-- itself is never in the payload (column grants), but the row id is, so anyone
-- watching the socket could tell who the spy was.
--
-- The fix
-- -------
-- Pick the spy first, then write every player's role in ONE statement:
-- is_spy = (id = v_spy). Each player row is updated exactly once, so every row
-- produces the same single event and none of them stands out.
--
-- Only role assignment changes. Everything else is copied unchanged from the
-- latest versions: start_game from 0005 (which also clears votes), next_round
-- from 0003.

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
  select count(*) into v_count from public.players where room_code = v_code;
  if v_count < 3 then raise exception 'You need at least 3 players to start'; end if;

  -- new game: roles + scores reset and the spy assigned in a single UPDATE, so
  -- every player row emits exactly one realtime event (see header)
  select id into v_spy from public.players where room_code = v_code order by random() limit 1;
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
declare v_code text := upper(trim(p_room_code)); v_spy uuid;
begin
  if not exists (select 1 from public.players
                 where room_code = v_code and player_uuid = p_player_uuid and is_host) then
    raise exception 'Only the host can start the next round';
  end if;
  if not exists (select 1 from public.rooms
                 where room_code = v_code and status = 'ended' and current_round < round_count) then
    raise exception 'There is no next round to start';
  end if;

  -- new round: roles reset and the spy assigned in a single UPDATE (see header);
  -- scores are kept across rounds
  select id into v_spy from public.players where room_code = v_code order by random() limit 1;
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

-- create or replace preserves existing grants; re-stated so this file is also
-- correct when the migrations are run in order against a fresh project.
grant execute on function public.start_game(uuid, text) to anon, authenticated;
grant execute on function public.next_round(uuid, text) to anon, authenticated;
