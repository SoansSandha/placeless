# Supabase — schema & game logic

This folder is the **version-controlled source of truth** for the Placeless database. The
live project was originally configured through the dashboard; these migrations document and
extend it. They are written to be **idempotent / safe to re-run**.

## What's here

| File | Contents |
|---|---|
| `migrations/0001_schema.sql` | Tables (`rooms`, `players`, `votes`, `events`), indexes, constraints. Adds the game-logic columns `rooms.current_round` and `rooms.winner`. |
| `migrations/0002_security.sql` | RLS policies + **column-level grants** that hide `is_spy`, `player_uuid`, and `location` from the client; the `players_public` / `rooms_public` views. |
| `migrations/0003_functions.sql` | All game mutations as `SECURITY DEFINER` RPCs (create/join, start, ready, accuse, vote, spy guess, timer expiry, host promotion, play again, leave) + the private `get_my_player` / `get_results` reads. |
| `migrations/0004_realtime_cron.sql` | Adds tables to the `supabase_realtime` publication and schedules the hourly cleanup job. |
| `migrations/0005_clear_votes_on_new_game.sql` | **Bugfix.** Clears a room's `votes` whenever a game resets to round 1 (`start_game` / `play_again`), plus a one-time cleanup of rows already on file. Without it the previous game's votes were read as the new game's — locking every player out of the vote. |
| `migrations/0006_atomic_role_assignment.sql` | **Bugfix.** `start_game` / `next_round` now reset roles and assign the spy in a single `UPDATE`. Assigning the spy in a separate statement produced one extra realtime event, for the spy's row only. |
| `migrations/0007_presence_host_failover.sql` | **Bugfix.** Private `player_presence` table (RLS on, no grants, not in the realtime publication) plus a `heartbeat` RPC that clients call every ~20s. When the host has been silent for more than 90s, the next heartbeat hands host to the earliest-joined player still present. Without it, a host who closed the tab without pressing Leave froze the room. |
| `migrations/0008_away_players.sql` | **Bugfix.** A player with no heartbeat for more than 90s counts as away (`player_is_away`, and a new `is_away` column on `players_public`). Away players don't count toward calling a vote, aren't waited for once a vote has been open 30s, aren't dealt the spy, don't count toward the 3 players a round needs, and give up their name or seat in a lobby if someone needs it. `heartbeat` re-checks both vote rules. Also: the spy leaving mid-round ends it as a players' win with no points, `next_round` rechecks the 3-player minimum, and new room codes leave out O, 0, I and 1. |
| `migrations/0009_secret_votes.sql` | **Secret votes (D3).** The browser can no longer read `votes`, and the table leaves the realtime feed; `rooms_public` gains `votes_cast` (a count, never who) and `get_my_vote` returns your own vote this round. Once a round ends, `get_results` also returns every vote in the order cast, how the round ended (`rooms.ended_by`: vote, guess or spy_left) and the place the Spy guessed (`rooms.spy_guess`). **Ship with the v1.4.0 client:** the v1.2.x client reads `votes` directly and listens to it on its realtime channel. Once this runs, that channel delivers no events at all, so a v1.2.x room stops updating live (settings, the round starting, votes) until it reloads onto the new client. There's no down migration. |
| `migrations/0010_name_rules.sql` | **Names that read as names.** `create_room` and `join_room` pass the name through a private `_clean_name`: it drops invisible characters (zero-width spaces, the Hangul fillers and the like) and direction controls, makes every run of spaces one space, then requires 2 to 20 characters, at least one letter or number, and refuses "You", which is what the game calls each player. The client applies the same rules first. Works with both the v1.2.1 and the v1.4.0 client, so it can run at any time. It stops before changing anything if the database's regular expressions don't count non-Latin letters as letters. |
| `migrations/0011_host_handover_and_stale_actions.sql` | **Bugfix (BUG-21, 22, 25, 27).** `leave_room` hands over host in one guarded `UPDATE` that skips players who are away or leaving too, so a group leaving together no longer empties the host seat. `play_again` resets the players only when it reset the room. `spy_guess` refuses a guess once the vote has started. The hourly cleanup leaves any room where a browser has sent a heartbeat in the last 10 minutes. **Run after `0009`:** it uses columns `0009` adds, and stops without changing anything if they aren't there. Nothing in the client depends on it. |
| `migrations/0012_locations.sql` | **A shorter list of locations (33 → 28).** Removes Embassy, Medieval Tournament, Ocean Liner, Polar Station and Theater; Movie Studio becomes Movie Theater and Service Station becomes Gas Station. **Ship with the v1.4.0 client:** the list must match `src/data/locations.js`, because the Spy can only guess a place on the client's list. |

## How to apply

Run the files in order in the Supabase **SQL editor** (or via the Supabase CLI). Because the
project already has the four base tables and some RLS, **review before running** — `0002`
will *replace* the read policies and re-grant column privileges to match this canonical state.

```
0001_schema.sql  →  0002_security.sql  →  0003_functions.sql  →  0004_realtime_cron.sql
  →  0005_clear_votes_on_new_game.sql  →  0006_atomic_role_assignment.sql
  →  0007_presence_host_failover.sql  →  0008_away_players.sql  →  0009_secret_votes.sql
  →  0010_name_rules.sql  →  0011_host_handover_and_stale_actions.sql  →  0012_locations.sql
```

`0004` requires the **pg_cron** extension (Database → Extensions). The realtime publication
edits assume the default `supabase_realtime` publication exists.

### Checking `0010`

Run this in the SQL editor after `0010`. It changes nothing: it calls the name check directly
and keeps the answers in a temporary table.

```sql
create temp table name_check (input text, outcome text);
do $$
declare v text;
begin
  foreach v in array array['  Sam   Lee  ', 'Sam' || U&'\200B', '王芳', 'Đức', 'محمد', '42',
                           'A', '..', U&'\3164\3164', '🔥🔥', 'you', ' YOU ', 'abcdefghijklmnopqrstu'] loop
    begin
      insert into name_check values (v, 'accepted as "' || public._clean_name(v) || '"');
    exception when others then
      insert into name_check values (v, sqlerrm);
    end;
  end loop;
end $$;
select * from name_check
union all
select 'anon can call _clean_name', has_function_privilege('anon', 'public._clean_name(text)', 'execute')::text
union all
select proname || ' uses _clean_name', (prosrc like '%_clean_name%')::text
  from pg_proc where proname in ('create_room', 'join_room');
```

Expected: the first six are accepted as `Sam Lee`, `Sam`, `王芳`, `Đức`, `محمد` and `42`. `A`,
the two fillers and the 21-letter name say "Name must be 2 to 20 characters"; `..` and the two
flames say "A name needs a letter or number"; both spellings of you say "That name is
reserved". `anon can call _clean_name` is `false`, and both functions use it (`true`).

### Checking `0011`

Run this in the SQL editor after `0011`. It only reads.

```sql
select 'leave_room hands over host in one guarded update' as "check",
       (prosrc like '%for no key update skip locked%' and prosrc like '%is_host = false%')::text as result
  from pg_proc where oid = 'public.leave_room(uuid, text)'::regprocedure
union all
select 'play_again stops if the room was not reset', (prosrc like '%if not found then return%')::text
  from pg_proc where oid = 'public.play_again(uuid, text)'::regprocedure
union all
select 'spy_guess refuses once the vote has started', (prosrc like '%too late to guess%')::text
  from pg_proc where oid = 'public.spy_guess(uuid, text, text)'::regprocedure
union all
select 'the browser can call all three',
       (has_function_privilege('anon', 'public.leave_room(uuid, text)', 'execute')
        and has_function_privilege('anon', 'public.play_again(uuid, text)', 'execute')
        and has_function_privilege('anon', 'public.spy_guess(uuid, text, text)', 'execute'))::text
union all
select 'one cleanup job, and it skips rooms with someone there',
       (count(*) = 1 and bool_and(command like '%player_presence%'))::text
  from cron.job where jobname = 'cleanup-stale-rooms'
union all
select 'rooms with players but no host', count(*)::text from public.rooms r
 where exists (select 1 from public.players p where p.room_code = r.room_code)
   and not exists (select 1 from public.players p where p.room_code = r.room_code and p.is_host)
union all
select 'letters or numbers: ½, Ⓐ, Ⅷ',
       concat_ws(', ', '½' ~ '[[:alnum:]]', 'Ⓐ' ~ '[[:alnum:]]', 'Ⅷ' ~ '[[:alnum:]]');
```

Expected: `true` on the first five rows, `0` rooms without a host, and `f, f, f` on the last
(what `placeless-dev` gave on 2026-12-23).
The last row checks that the name forms and this database agree on what a letter is (BUG-26).
A different answer there breaks nothing: a rare name gets the server's message instead of the
form's.

### Checking `0012`

Run this in the SQL editor after `0012`. It only reads: it asks the server for 5,000 random
locations and looks at which ones came up.

```sql
with draws as (select public._random_location() as place from generate_series(1, 5000))
select 'different locations' as "check", count(distinct place)::text as result from draws
union all
select 'old locations still picked', count(*)::text from draws
 where place in ('Embassy', 'Medieval Tournament', 'Ocean Liner', 'Polar Station', 'Theater',
                 'Movie Studio', 'Service Station')
union all
select 'Gas Station and Movie Theater are picked', (count(distinct place) = 2)::text from draws
 where place in ('Gas Station', 'Movie Theater')
union all
select 'the browser can call _random_location',
       has_function_privilege('anon', 'public._random_location()', 'execute')::text
union all
select 'the list', string_agg(distinct place, ', ' order by place) from draws;
```

Expected: `28`, `0`, `true`, `false`, then the 28 names in `src/data/locations.js`.

## Security model (important)

There is **no Supabase auth**. A player's identity is the unguessable UUID stored in their
browser (`localStorage` key `placeless_player_id`) — treat it as a **bearer secret**.

- The client may **never** read `is_spy`, `player_uuid`, or `rooms.location` — these are
  withheld by column `GRANT`s, so they don't appear in query results *or* realtime payloads.
- The spy's role and the secret location reach the right player only through
  `get_my_player(player_uuid, room_code)`, which is authorized by the bearer UUID.
- Every write is a `SECURITY DEFINER` RPC that re-checks authorization (host-only actions,
  "you're in this room", "not yourself", capacity, etc.). Anon has **no** direct
  insert/update/delete.
- Who voted for whom is never readable while a vote is open: `votes` has no grants, and
  the votes reach the client only through `get_results`, once the round has ended.
- Realtime is used purely as a *"something changed, refetch"* signal — the client never
  trusts realtime payloads for secret data.

> **Verify after applying:** confirm a plain `select * from players` as the `anon` role
> fails on the `is_spy`/`player_uuid` columns, and that a realtime subscription to `players`
> does not deliver `is_spy`. Column-grant enforcement in realtime payloads depends on your
> Postgres/Realtime version; the client is written defensively regardless.

## Win conditions (encoded in the RPCs)

| Outcome | `rooms.winner` | Points | Where |
|---|---|---|---|
| Untied plurality vote lands on the spy | `players` | 1 to each player who voted for the spy | `resolve_votes` |
| Vote misses (wrong person, a tie, or no votes) | `spy` | 1 to the spy | `resolve_votes` |
| Spy guesses the location correctly | `spy` | 1 to the spy | `spy_guess` |
| Spy guesses wrong | `players` | none | `spy_guess` |
| The spy leaves during the round or the vote | `players` | none | `leave_room` (`0008`) |

The round's clock running out doesn't end the round: `expire_timer` starts the vote. The
vote closes when everyone present has voted (`_resolve_if_all_voted`, from `cast_vote`),
after 5 minutes (`expire_vote`) or when the host closes it (`skip_vote`), and each of those
calls `resolve_votes`. (Until 2026-12-19 this table said the spy won when the clock ran
out; `expire_timer` has started the vote since `0003`.)
