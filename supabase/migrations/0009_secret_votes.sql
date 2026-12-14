-- Placeless — secret votes (decision D3, Task 3.6) and what the verdict ticket needs
-- (Task 3.7).
--
-- D3: nobody can see who voted for whom until the vote closes
-- -----------------------------------------------------------
-- Until now anyone could read public.votes, so who voted for whom could be read
-- from the API (and from the realtime feed) while the vote was still open. Seeing
-- where votes land lets later voters pile on, and it shows the Spy who suspects them.
-- Now:
--   * the browser can't read public.votes at all, and it leaves the realtime feed;
--   * rooms_public gains votes_cast: how many votes are in for the current round.
--     A number, never who. cast_vote already updates the room row (_touch), so the
--     room's realtime signal still fires on every vote;
--   * get_my_vote returns the caller's own vote this round, so "You voted for Sam"
--     survives a refresh;
--   * once the round has ended, get_results returns every vote of the round, in the
--     order they were cast, for the one-by-one reveal on the verdict ticket.
--
-- The verdict ticket: how the round ended, and the Spy's guess
-- ------------------------------------------------------------
-- The verdict is written for the player reading it ("You caught the Spy.", "You got
-- away with it."), so the client needs to know how the round ended. rooms gains:
--   * ended_by: 'vote', 'guess' or 'spy_left', set by whatever ends the round;
--   * spy_guess: the place the Spy guessed, when the round ended on a guess. Before,
--     only whether the guess was right was logged, so a wrong guess couldn't be named.
-- get_results returns both. A guess was right exactly when the Spy won a round that
-- ended on a guess.
--
-- Deploy order: this and the v1.4.0 client go out together. The v1.2.x client listens
-- to public.votes on its realtime channel; once votes leaves the publication and can't
-- be read, that channel still joins but delivers no events at all, so v1.2.x stops
-- updating live (settings, the round starting, votes). Found on placeless-dev on
-- 2026-12-13. The v1.4.0 client needs this migration in turn. Run it on placeless-dev
-- first; on production, run it at the moment v1.4.0 deploys.
--
-- Copied from their latest versions and changed only where marked D3 or VERDICT:
-- resolve_votes and spy_guess from 0003, leave_room from 0008.

-- the result of a round ---------------------------------------------------------
alter table public.rooms add column if not exists ended_by text;
alter table public.rooms add column if not exists spy_guess text;

alter table public.rooms drop constraint if exists rooms_ended_by_check;
alter table public.rooms add constraint rooms_ended_by_check
  check (ended_by in ('vote', 'guess', 'spy_left'));

-- D3: the browser can't read votes ------------------------------------------------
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

-- D3: how many votes are in, never who ---------------------------------------------
-- SECURITY DEFINER so the rooms_public view (which runs as the caller) can count the
-- votes without the browser being able to read them.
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

-- D3: your own vote this round ------------------------------------------------------
-- The player uuid is the caller's bearer secret, as in get_my_player: it only ever
-- returns the vote of the player who holds it.
create or replace function public.get_my_vote(p_player_uuid uuid, p_room_code text)
returns uuid language sql stable security definer set search_path = public as $$
  select v.accused_id
    from public.votes v
    join public.rooms r   on r.room_code = v.room_code and v.round = r.current_round
    join public.players p on p.id = v.voter_id
   where v.room_code = upper(trim(p_room_code))
     and p.player_uuid = p_player_uuid;
$$;

-- tally the vote and end the round (from 0003) ----------------------------------------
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
    -- VERDICT: record how the round ended
    update public.rooms set status = 'ended', winner = 'players', last_activity_at = now(),
                            ended_by = 'vote', spy_guess = null
     where room_code = v_code and status = 'voting';
  else
    -- the spy evaded (no votes, a tie, or the wrong target) — the spy scores
    update public.players set score = score + 1 where id = v_spy;
    -- VERDICT: record how the round ended
    update public.rooms set status = 'ended', winner = 'spy', last_activity_at = now(),
                            ended_by = 'vote', spy_guess = null
     where room_code = v_code and status = 'voting';
  end if;

  insert into public.events (room_code, type) values (v_code, 'game_end');
end;
$$;

-- the Spy guesses the location (from 0003) --------------------------------------------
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
  update public.rooms
     set status = 'ended', winner = case when v_correct then 'spy' else 'players' end,
         last_activity_at = now(), ended_by = 'guess', spy_guess = trim(p_location)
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

-- leave the room (from 0008) -------------------------------------------------------------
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

-- the result of the round that just ended ---------------------------------------------
-- New columns, so drop and recreate: CREATE OR REPLACE can't change a function's
-- result columns. The first four are unchanged, so older clients still read them.
-- votes is [{ "voter_id", "accused_id" }] in the order they were cast; it is only
-- returned once the round has ended (status = 'ended').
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

-- grants ----------------------------------------------------------------------------------
-- The rooms view calls room_votes_cast as the browser's role, so the browser needs
-- EXECUTE on it. It only ever returns a count.
grant execute on function public.room_votes_cast(text)          to anon, authenticated;
grant execute on function public.get_my_vote(uuid, text)        to anon, authenticated;
grant execute on function public.get_results(text)              to anon, authenticated;
grant execute on function public.spy_guess(uuid, text, text)    to anon, authenticated;
grant execute on function public.leave_room(uuid, text)         to anon, authenticated;
grant select on public.rooms_public to anon, authenticated;
-- resolve_votes stays internal (0003 revoked it; CREATE OR REPLACE keeps that).
revoke all on function public.resolve_votes(text) from public, anon, authenticated;
