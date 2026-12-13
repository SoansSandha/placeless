-- Placeless — fix: a host who vanished without pressing Leave froze the room.
--
-- The bug
-- -------
-- Host only changed hands in leave_room (someone pressed Leave) or promote_host
-- (the room had no host row at all). A host who closed the tab, lost signal or
-- whose phone died still had their players row, so neither ran. Nobody could
-- start the game, start the next round or skip a stuck vote.
--
-- The fix
-- -------
-- Every seated browser calls heartbeat() about every 20 seconds. heartbeat()
-- records the caller in player_presence and, when the host has been silent for
-- more than 90 seconds, hands host to the earliest-joined player who is still
-- sending heartbeats. 90 seconds sits well above the ~60 second timer throttling
-- browsers apply to background tabs, so a host who is only tabbed away keeps it.
--
-- A host with no heartbeat on record counts as present. That covers a browser
-- still running the old app (which never sends heartbeats) and the moment between
-- joining and the first heartbeat, so no room changes host just because this
-- shipped.
--
-- Concurrency: a handover takes a per-room advisory lock, so two heartbeats that
-- arrive together can't both hand host over. The demote and promote are guarded
-- (is_host = true / is_host = false), so a transfer_host or leave_room landing at
-- the same moment can't leave the room with two hosts.

create table if not exists public.player_presence (
  player_id    uuid primary key references public.players(id) on delete cascade,
  last_seen_at timestamptz not null default now()
);

-- Private: written only by heartbeat(). The client can't read it, and it is
-- deliberately NOT added to the supabase_realtime publication, so heartbeats
-- never make every player refetch.
alter table public.player_presence enable row level security;
revoke all on public.player_presence from public, anon, authenticated;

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

  -- Fast path, taken by almost every call: the host was seen recently, or has no
  -- heartbeat on record (see header). No lock.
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

grant execute on function public.heartbeat(uuid, text) to anon, authenticated;
