-- Placeless — names that read as names (Task 5.2, the break-ui review).
--
-- Until now a name only had to be 2 to 20 characters after trimming spaces, so a
-- room could hold names that print as nothing, names that look exactly like someone
-- else's, and a player called "You". Now create_room and join_room pass the name
-- through _clean_name, which:
--   * drops the invisible characters (soft hyphen, zero-width space, word joiner,
--     byte-order mark, and the Hangul fillers, which Unicode counts as letters but
--     print as nothing) and the direction controls that can flip the text around a
--     name, so "Sam" and "Sam" plus a zero-width space are the same name and the
--     duplicate check catches them;
--   * makes every run of spaces, tabs or line breaks one space, and trims the ends;
--   * still requires 2 to 20 characters, counted after that;
--   * requires at least one letter or number;
--   * refuses "You" in any case: the game calls each player "You" ("You voted for
--     Sam"), so a player named You makes those lines read wrong for everyone else.
-- The client (useRoom.js: normaliseName and nameError) applies the same rules before
-- it sends anything, and sends the cleaned name.
--
-- Works with both clients. The v1.2.1 client shows the two new messages under the
-- button as they come; the v1.4.0 client shows its own words beside the name field.
-- So this can run on production at any time, before or with the release.
--
-- Names already in a room are left as they are; rooms are cleared out within hours.
--
-- Copied from their latest versions in 0008 and changed only where marked NAMES.
--
-- The whole file runs as one transaction, so if the check below stops it, nothing
-- has changed.

begin;

-- NAMES: [[:alnum:]] follows the database's character type. On a database whose
-- regular expressions only know ASCII letters, the letter-or-number check would turn
-- away names like 王芳, Đức or Наташа, so stop before changing anything.
do $$
begin
  if not ('王' ~ '[[:alnum:]]' and 'Đ' ~ '[[:alnum:]]' and 'я' ~ '[[:alnum:]]'
          and 'ن' ~ '[[:alnum:]]' and 'क' ~ '[[:alnum:]]' and '김' ~ '[[:alnum:]]') then
    raise exception '0010 stopped, nothing changed: this database''s regular expressions don''t count non-Latin letters as letters, so the name check would refuse names like 王芳';
  end if;
end;
$$;

-- internal: a player's name as the room will show it, or an error saying why not --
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
  v_name := public._clean_name(p_username); -- NAMES: raises if the name won't do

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
  v_name := public._clean_name(p_username); -- NAMES: raises if the name won't do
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

-- grants ------------------------------------------------------------------------
-- _clean_name is internal. New functions are executable by PUBLIC by default (and
-- Supabase also grants the browser roles), so revoke explicitly.
revoke all on function public._clean_name(text) from public, anon, authenticated;

-- create or replace preserves existing grants; re-stated so this file is also
-- correct when the migrations are run in order against a fresh project.
grant execute on function public.create_room(uuid, text)     to anon, authenticated;
grant execute on function public.join_room(uuid, text, text) to anon, authenticated;

commit;
