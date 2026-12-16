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

## How to apply

Run the files in order in the Supabase **SQL editor** (or via the Supabase CLI). Because the
project already has the four base tables and some RLS, **review before running** — `0002`
will *replace* the read policies and re-grant column privileges to match this canonical state.

```
0001_schema.sql  →  0002_security.sql  →  0003_functions.sql  →  0004_realtime_cron.sql
  →  0005_clear_votes_on_new_game.sql  →  0006_atomic_role_assignment.sql
  →  0007_presence_host_failover.sql  →  0008_away_players.sql  →  0009_secret_votes.sql
```

`0004` requires the **pg_cron** extension (Database → Extensions). The realtime publication
edits assume the default `supabase_realtime` publication exists.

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

| Outcome | `rooms.winner` | Where |
|---|---|---|
| Untied plurality vote lands on the spy | `players` | `cast_vote` |
| Vote misses (wrong person, or a tie) | `spy` | `cast_vote` |
| Spy guesses the location correctly | `spy` | `spy_guess` |
| Spy guesses wrong | `players` | `spy_guess` |
| Timer expires with no resolution | `spy` | `expire_timer` |
