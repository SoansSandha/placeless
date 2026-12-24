# High-Impact Bug Fixes Implementation Plan

**Status: done.** All four fixes are live on production: BUG-01 through `0005`, BUG-02
through `0006`, BUG-03 through `0007` and the heartbeat, and BUG-04 in the client (v1.1.0,
2026-12-12 and 2026-12-13). Live games on 2026-12-13 confirmed BUG-02's and BUG-03's fixes.
Still to test in a live game: two games in a row in one room (BUG-01) and a player who
backgrounds the app (BUG-04); both are on the redesign's real-device list (Task 5.4 of
`2026-12-13-design-audit-redesign.md`). The rest of this file is the plan as it was written.
The migrations it names, `0005` to `0007`, were folded into `0001`–`0003` on 2026-12-24
(`supabase/README.md` → The old numbers).

**Goal:** Fix the four High issues in [`docs/known-issues.md`](../../known-issues.md):
- BUG-01: old votes break the next game
- BUG-02: the spy's identity leaks over realtime
- BUG-03: the room freezes when the host vanishes
- BUG-04: players miss updates after backgrounding the app

**Architecture:**
- BUG-01 and BUG-02 are database-only. They redefine `start_game` / `next_round` so a new
  game clears its votes and assigns roles in **one** `UPDATE`.
- BUG-04 is client-only. Every realtime signal, reconnect, tab refocus and return to online
  triggers one debounced full re-fetch in `useGameRoom`.
- BUG-03 adds a heartbeat table that isn't broadcast over realtime, plus a `heartbeat` RPC
  that hands host to the earliest-joined active player once the host has been silent for
  90 seconds.

**Tech stack:** Supabase Postgres (plpgsql, `SECURITY DEFINER` RPCs), supabase-js 2.105 /
realtime-js 2.105, React 19.

---

## Decisions needed

| # | Decision | Recommendation |
|---|---|---|
| D1 | Has `0005_clear_votes_on_new_game.sql` already been run on production Supabase? | ✅ **Answered:** yes. It had already been run, and it was run again on 2026-12-12 |
| D2 | Set up a separate **staging** Supabase project to test migrations before production? | ✅ **Answered (2026-12-12):** no. Production only; migrations are tested on production |
| D3 | Approve the database changes: new migration `0006` (redefines `start_game`, `next_round`) and `0007` (new table `player_presence`, new RPC `heartbeat`) | ✅ Both approved 2026-12-12 |
| D4 | Host handover when the host goes silent: **automatic** after 90s, or a manual "Take over as host" button for other players? | ✅ **Answered (2026-12-12): automatic.** Matches the requirements doc and needs no extra UI. Downside: a host who leaves the app for 90+ seconds (e.g. on iOS) loses host and has to be given it back with "Make host" |
| D5 | Include BUG-05 (comes free with Task 3) and BUG-09 (a one-line addition) in the Task 3 PR? | **Yes** |
| D6 | When to commit `docs/known-issues.md`? The repo is public and BUG-02 describes a working cheat | Commit it with, or after, the Task 2 fix going live |

## Ground rules

- **Branch per task**, off `origin/dev` (which already has 0005). PR into `dev`, then `dev` → `main`, as in previous releases. Commit and push only when asked.
- **Database first, then client.** Run each migration (staging first, then production) before merging client code that depends on it.
- **No test runner exists**, and adding one needs approval. Each task therefore has SQL checks to run in the SQL editor plus manual browser steps.
- **Testing multiple players:** identity lives in `localStorage`, so each player needs their own storage. Use e.g. Chrome, a Chrome incognito window, Edge, and Firefox. Two tabs in the same profile are the **same** player.
- After each task, update `supabase/README.md` (migration table + run order), the status column in `docs/known-issues.md`, and the status sections in CLAUDE.md / GEMINI.md.
- Run lint (`npm run lint`) and the build (`npm run build`) before every PR.

## Rollout order

| Order | Task | Fixes | Where | Size |
|---|---|---|---|---|
| 0 | Staging Supabase project | (enables testing) | Supabase dashboard | You, ~15 min |
| 1 | Ship 0005 | BUG-01 | Supabase + merge `dev` → `main` | Small, already written |
| 2 | Single-statement role assignment (`0006`) | BUG-02 | Supabase | Small (~40 lines SQL) |
| 3 | Re-fetch on reconnect, refocus and every realtime signal | BUG-04, BUG-05, BUG-09 | `useGameRoom.js` | Small (~50 lines JS) |
| 4 | Heartbeat + automatic host handover (`0007` + client) | BUG-03 (groundwork for BUG-08) | Supabase + `useGameRoom.js` | Medium (~80 SQL + ~20 JS) |

Tasks 2 and 3 don't depend on each other and can be done in either order.

---

### Task 0: Staging Supabase project (recommended, done by you)

**Status: skipped** (D2: production only).

- [ ] Create a free Supabase project named e.g. `placeless-staging`.
- [ ] Enable the **pg_cron** extension (Database → Extensions).
- [ ] In the SQL editor, run `0001` → `0002` → `0003` → `0004` → `0005`.
- [ ] Put the staging URL and anon key in your local `.env` (agents never touch `.env`), then `npm run dev`.

---

### Task 1: Ship the old-votes fix (BUG-01)

**Files:** none new. The fix is commit `3022ab2` on `dev` (`supabase/migrations/0005_clear_votes_on_new_game.sql`).

**Status: done (2026-12-12),** apart from the live playtest.

- [x] **Step 1:** Run `0005` on staging. _Skipped: there's no staging project._
- [ ] **Step 2: Test.** Three players play a 1-round game with votes cast → New Game → Start → call a vote. Votes should start unlocked with a 0 tally, and the round should resolve only after everyone votes. _Not run yet._
- [x] **Step 3:** Open a PR from `dev` to `main` that includes `3022ab2`. _PR #13, merged._
- [x] **Step 4:** Run `0005` on production. _It had already been run, and was run again. It's safe to run again: `create or replace` plus a cleanup that only deletes votes no code reads any more._

**Acceptance criteria**
- [x] No live vote has old votes mixed in. On production this returned 0:
  `select count(*) from votes v join rooms r using (room_code) where r.status = 'voting' and v.round = r.current_round and v.created_at < r.voting_started_at;`
  (Votes from earlier rounds of the current game are expected to remain. `next_round` doesn't clear them, and they don't collide.)
- [x] `start_game` and `play_again` both clear votes (checked in `pg_proc`).
- [ ] A second game in the same room gets normal voting in every round. _Not playtested yet._

---

### Task 2: Single-statement role assignment (BUG-02)

**Status (2026-12-12): live on production.** `0006` was run and verified: `pg_proc` shows both functions changed, and no active room has a spy count other than 1. Shipped in v1.1.0 (PR #14). WebSocket check passed in a live game on 2026-12-13: no message matched `is_spy|player_uuid|location`.

**Files:**
- Create: `supabase/migrations/0006_atomic_role_assignment.sql`
- Modify: `supabase/README.md` (migration table + run order)

**Why this works:** one `UPDATE` touching every player's row produces exactly one realtime
event per player, and those events look the same whether or not the row is the spy's. This
version of `start_game` keeps 0005's vote clearing, because 0006 replaces 0005's definition.

- [ ] **Step 1: Write `0006_atomic_role_assignment.sql`.**

```sql
-- Placeless — fix: the spy's identity leaked through realtime.
-- start_game/next_round used to reset every player, then run a SECOND update on the
-- spy's row alone. Every updated row sends a realtime event (with the row's id and
-- username) to everyone in the room, so the one extra event named the spy.
-- Now every role is assigned in a single UPDATE: one identical-looking event per player.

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

  -- pick the spy first, then reset + assign every role in ONE statement (see header)
  select id into v_spy from public.players where room_code = v_code order by random() limit 1;
  update public.players
     set is_spy = (id = v_spy), is_ready = false, score = 0, wants_vote = false
   where room_code = v_code;

  -- carried over from 0005: a new game restarts at round 1, so old votes must go
  delete from public.votes where room_code = v_code;

  update public.rooms
     set location = public._random_location(), status = 'playing', current_round = 1,
         started_at = now(), voting_started_at = null, winner = null, last_activity_at = now()
   where room_code = v_code;

  insert into public.events (room_code, type, payload)
  values (v_code, 'game_start', jsonb_build_object('players', v_count, 'round', 1));
end;
$$;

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

  -- one statement for every role, so the spy's row is indistinguishable (see header)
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

grant execute on function public.start_game(uuid, text) to anon, authenticated;
grant execute on function public.next_round(uuid, text) to anon, authenticated;
```

- [ ] **Step 2:** Run `0006` on staging. Then confirm with this query that it returns 0 rows (exactly one spy per active room):
  `select room_code from players join rooms using (room_code) where status in ('playing','voting') group by room_code having count(*) filter (where is_spy) <> 1;`
- [ ] **Step 3: Check the realtime messages (BUG-02 itself).** In one player's browser, open DevTools → Network → WS and select the realtime socket. Start a game: each player's id should appear in **exactly one** `players` UPDATE message. Repeat for Next Round.
- [ ] **Step 4: Check which columns are sent (the open question in `known-issues.md`).** In those same messages, confirm the `players` record has **no** `is_spy` or `player_uuid`, and the `rooms` record has **no** `location`.
  - If they're absent, record that in `known-issues.md` and `supabase/README.md`.
  - **If they're present, stop.** That's a bigger leak (`player_uuid` is each player's login secret). The fix becomes moving the secret columns into tables that realtime doesn't broadcast, which needs its own plan.
- [ ] **Step 5:** Run `0006` on production, then repeat Step 3 against production.

**Acceptance criteria**
- [ ] When a game starts or a new round starts, each player's id appears in exactly one `players` realtime message.
- [ ] Every room in `playing` / `voting` has exactly one spy.
- [ ] Hidden columns are confirmed absent from realtime messages (or the stop-and-escalate path is taken).

**Rollback:** re-run only the `start_game` from `0005` and the `next_round` from `0003`. Don't re-run all of `0003`, because that would also bring back BUG-01.

---

### Task 3: Re-fetch on reconnect, refocus and every realtime signal (BUG-04, BUG-05, BUG-09)

**Status (2026-12-12):** PR #15 (`fix/realtime-resync`) merged into `dev`, not yet in `main`. Lint and build pass. Not yet tested in a live game.

**Files:**
- Modify: `src/hooks/useGameRoom.js`

**Why this works:** realtime is only a "something changed" signal, and nothing missed while
disconnected is replayed. So every signal goes through one debounced `refetchAll`. Checked
in the installed realtime-js 2.105 source: the `subscribe` callback receives `SUBSCRIBED`
on the first join **and on every automatic reconnect**, because the client resends the same
join request and its handlers stay attached. The debounce (150 ms) folds bursts into one
re-fetch, e.g. `start_game`'s one-event-per-player.

- [ ] **Step 1:** Add `useRef` to the React import.

```js
import { useState, useEffect, useCallback, useRef } from 'react';
```

- [ ] **Step 2:** Add `refetchAll` and a debounced `scheduleRefetch` after the fetchers.

```js
  // Re-read everything this screen depends on. Realtime only says "something changed",
  // and a dropped connection never replays what was missed, so every signal comes here.
  const refetchAll = useCallback(async () => {
    const latest = await fetchRoom();
    if (!latest) return; // undefined = network error (keep last state); null = room gone
    if (latest.status !== 'ended') setResults(null); // BUG-09: never show last round's results
    await Promise.all([
      fetchMe(),
      fetchPlayers(),
      latest.status === 'voting' ? fetchVotes() : null,
      latest.status === 'ended' ? fetchResults() : null,
    ]);
  }, [fetchRoom, fetchMe, fetchPlayers, fetchVotes, fetchResults]);

  // Bursts of events (e.g. one per player when a round starts) collapse into one refetch.
  const refetchTimer = useRef(null);
  const scheduleRefetch = useCallback(() => {
    clearTimeout(refetchTimer.current);
    refetchTimer.current = setTimeout(refetchAll, 150);
  }, [refetchAll]);

  useEffect(() => {
    const timerRef = refetchTimer; // local copy keeps react-hooks lint happy in cleanup
    return () => clearTimeout(timerRef.current);
  }, []);
```

- [ ] **Step 3:** Replace the realtime effect.

```js
  // --- realtime: any change to this room -> one full refetch ------------------
  useEffect(() => {
    const filter = `room_code=eq.${roomCode}`;
    const channel = supabase
      .channel(`room:${roomCode}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'rooms', filter }, scheduleRefetch)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'players', filter }, scheduleRefetch)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'votes', filter }, scheduleRefetch)
      // SUBSCRIBED fires on the first join AND after every automatic reconnect: catch up
      // on anything missed while the socket was down (or before it first connected).
      .subscribe((status) => { if (status === 'SUBSCRIBED') scheduleRefetch(); });
    // Always clean up the subscription on unmount to avoid leaks / dupes.
    return () => { supabase.removeChannel(channel); };
  }, [roomCode, scheduleRefetch]);
```

- [ ] **Step 4:** Add a refocus / back-online effect. Phones suspend background tabs, and the socket may not have noticed the drop yet when the tab becomes visible again.

```js
  // --- catch up when the tab returns to view or the network comes back ---------
  useEffect(() => {
    const onVisible = () => { if (document.visibilityState === 'visible') scheduleRefetch(); };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('online', scheduleRefetch);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('online', scheduleRefetch);
    };
  }, [scheduleRefetch]);
```

- [ ] **Step 5:** Leave the initial-load effect as it is (it handles the redirect to the join page). Run `npm run lint` and `npm run build`.
- [ ] **Step 6: Manual tests** (staging, at least 3 players):
  - Player B sets DevTools → Network → **Offline**. Host starts the game. After 10 seconds B goes back **Online**, and B should show Playing within about 3 seconds without refreshing.
  - B switches to another tab for 2+ minutes while a vote is called and resolved. On return, B should show the correct screen.
  - On an iPhone in Safari, switch to another app for 60 seconds during a phase change. On return, the correct screen should show.
  - A non-host presses **Leave**. Everyone else's player list and counts should update within about 1 second (BUG-05).
  - From round 2 on, the results screen should never show the previous round's spy or location, even briefly (BUG-09).

**Acceptance criteria**
- [ ] After a disconnect or backgrounding, the screen catches up within about 3 seconds of reconnecting or returning, with no refresh needed.
- [ ] Player lists update when anyone leaves.
- [ ] No previous-round results flash.
- [ ] Lint is clean and the build passes.

**Rollback:** revert the PR (client-only, no database impact).

---

### Task 4: Heartbeat and automatic host handover (BUG-03)

**Status (2026-12-12):** `0007` live on production. Verified: `heartbeat` exists, anon can't read `player_presence`, and every room has one host. The publication check wasn't reported. Client in PR #16 (`fix/host-failover`) into `dev`. Lint and build pass. Not yet tested in a live game.

**The committed `0007` differs from the Step 1 sketch below in three places:**
- A host with **no** heartbeat on record counts as present. The sketch's `joined_at` fallback would have handed host away from any old-app host in a room older than 90 seconds as soon as another player reloaded.
- Handovers serialize on a per-room **advisory lock**, not `rooms ... for update`. `leave_room` and the `_touch` calls take player rows first and the room row second, so a room-row lock taken first could deadlock with them.
- The chosen player's row is locked (`for update of p`), and the old host is demoted **first** with a guard. If `transfer_host` or `leave_room` changed the host meanwhile, the handover stops instead of leaving two hosts.

**Files:**
- Create: `supabase/migrations/0007_presence_host_failover.sql`
- Modify: `src/hooks/useGameRoom.js`
- Modify: `supabase/README.md`

**Design:**
- Each seated player's browser calls `heartbeat()` every 20 seconds, and again as soon as
  the tab becomes visible.
- Heartbeat times go in a new `player_presence` table. The table is **not** broadcast over
  realtime: heartbeats must not set off a re-fetch on every player every 20 seconds.
- Fast path (almost every call): record my heartbeat, see that the host is fresh, and
  return with no lock.
- Slow path (only when the host has been silent for more than 90 seconds): lock the room
  row, check again, then hand host to the **earliest-joined player still sending
  heartbeats**. It uses the CLAUDE.md guarded-update pattern (`where is_host = false`)
  inside one locked transaction, so simultaneous heartbeats can't produce two hosts.
- Why 90 seconds: Chrome slows timers in tabs hidden for more than 5 minutes to about once
  a minute, so the threshold has to be well above 60 seconds to avoid flip-flopping.
- A player with no heartbeat yet counts as last seen at `joined_at`. So rooms that already
  exist when this ships, and players whose browser is still running the old code, don't
  trigger a handover the moment it goes live.

- [ ] **Step 1: Write `0007_presence_host_failover.sql`.**

```sql
-- Placeless — fix: a host who vanished without pressing Leave froze the room.
-- Clients heartbeat every ~20s; when the host has been silent > 90s, the next
-- heartbeat from anyone in the room hands host to the eldest player still present.

create table if not exists public.player_presence (
  player_id    uuid primary key references public.players(id) on delete cascade,
  last_seen_at timestamptz not null default now()
);

-- private: written only by heartbeat(); never readable by the client and NOT added to
-- the supabase_realtime publication (heartbeats must not trigger refetches)
alter table public.player_presence enable row level security;
revoke all on public.player_presence from anon, authenticated;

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
  if v_me is null then return; end if; -- not seated (left, or room gone)

  insert into public.player_presence (player_id, last_seen_at) values (v_me, now())
  on conflict (player_id) do update set last_seen_at = excluded.last_seen_at;

  -- fast path: host present and recently seen -> nothing to do (no lock taken)
  -- (a host who has never heartbeated counts as seen at joined_at)
  select p.id, coalesce(pp.last_seen_at, p.joined_at) into v_host, v_host_seen
    from public.players p left join public.player_presence pp on pp.player_id = p.id
   where p.room_code = v_code and p.is_host
   limit 1;
  if v_host is not null and v_host_seen >= now() - c_stale then return; end if;

  -- slow path: serialize on the room row, then re-check before handing over
  perform 1 from public.rooms where room_code = v_code for update;
  select p.id, coalesce(pp.last_seen_at, p.joined_at) into v_host, v_host_seen
    from public.players p left join public.player_presence pp on pp.player_id = p.id
   where p.room_code = v_code and p.is_host
   limit 1;
  if v_host is not null and v_host_seen >= now() - c_stale then return; end if;

  -- eldest player still heartbeating (always at least the caller)
  select p.id into v_new
    from public.players p join public.player_presence pp on pp.player_id = p.id
   where p.room_code = v_code and pp.last_seen_at >= now() - c_stale
   order by p.joined_at asc
   limit 1;
  if v_new is null or v_new = v_host then return; end if;

  update public.players set is_host = false where id = v_host and is_host = true;
  update public.players set is_host = true  where id = v_new  and is_host = false;
  perform public._touch(v_code);
  insert into public.events (room_code, type, payload)
  values (v_code, 'host_failover', jsonb_build_object('from', v_host, 'to', v_new));
end;
$$;

grant execute on function public.heartbeat(uuid, text) to anon, authenticated;
```

- [ ] **Step 2:** Run `0007` on staging. Confirm `select * from pg_publication_tables where pubname = 'supabase_realtime';` does **not** list `player_presence`.
- [ ] **Step 3:** Add the heartbeat effect to `useGameRoom.js`, below the host-promotion effect. Leave the existing `promote_host` effect in place as a fallback.

```js
  // --- heartbeat: tells the server we're still here, so it can hand host to someone
  // else if the host vanishes without pressing Leave (heartbeat() does the handover).
  // 20s keeps well inside the server's 90s threshold, even with background throttling.
  const meId = me?.id;
  useEffect(() => {
    if (!meId) return undefined; // only seated players heartbeat
    const beat = () => {
      supabase.rpc('heartbeat', { p_player_uuid: playerUuid, p_room_code: roomCode })
        .then(({ error }) => { if (error) console.error('heartbeat', error); });
    };
    beat();
    const interval = setInterval(beat, 20000);
    const onVisible = () => { if (document.visibilityState === 'visible') beat(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [meId, playerUuid, roomCode]);
```

- [ ] **Step 4:** Run `npm run lint` and `npm run build`.
- [ ] **Step 5: Manual tests** (staging, 3 players):
  - **Lobby:** the host **closes their tab** without pressing Leave. Within about 90–110 seconds the earliest-joined remaining player becomes host and can press Start.
  - **Between rounds:** the same thing on the results screen. The new host can press Next Round.
  - **Brief absence:** the host switches tabs for 30 seconds and keeps host.
  - **Return after handover:** the old host comes back as a normal player, and "Make host" can give it back.
  - **Exactly one host:** while two players heartbeat at the same moment during a handover, this returns 0 rows:
    `select room_code from players group by room_code having count(*) filter (where is_host) <> 1;`
- [ ] **Step 6:** Run `0007` on production **first**, then merge and deploy the client. Old browsers simply don't send heartbeats (and are protected by the `joined_at` fallback). New browsers would fail if the RPC didn't exist yet.

**Acceptance criteria**
- [ ] A host who disappears is replaced within about 2 minutes, in every phase.
- [ ] A host who is briefly away (under 90 seconds) keeps host.
- [ ] Every room always has exactly one host.
- [ ] `player_presence` isn't broadcast over realtime and can't be read by anon.
- [ ] Lint is clean and the build passes.

**Rollback:** revert the client PR, then `drop function public.heartbeat(uuid, text); drop table public.player_presence;`.

---

## Follow-ups this enables (not in scope here)

- **BUG-08 (players who closed their tab):** once heartbeats exist, `call_vote` and `cast_vote` can leave silent players out of their totals, and lobbies can drop players silent for more than about 5 minutes. Separate decision and plan.
- **BUG-10 / BUG-11:** small guards in `leave_room` / `next_round`. They could go into `0006` if you want them now.
- **If the Task 2 check finds hidden columns in realtime messages:** move `is_spy`, `player_uuid` and `rooms.location` into tables realtime doesn't broadcast. That needs its own plan.
