# Supabase — schema & game logic

This folder is the **version-controlled source of truth** for the Placeless database. The
live project was originally configured through the dashboard; these migrations document and
extend it. They are written to be **idempotent / safe to re-run**.

## What's here

| File | Contents |
|---|---|
| `migrations/0001_schema.sql` | Tables (`rooms`, `players`, `votes`, `player_presence`, `events`), indexes and constraints. |
| `migrations/0002_security.sql` | RLS policies and the **column-level grants** that hide `is_spy`, `player_uuid` and `location` from the client; `player_is_away`; the `players_public` and `rooms_public` views. `player_presence` is private: RLS on, no grants. |
| `migrations/0003_functions.sql` | Every game action as a `SECURITY DEFINER` RPC, with the rules they share (away players, dealing roles, clearing votes, names) explained at the top. It stops before changing anything if the database's regular expressions don't count non-Latin letters as letters. |
| `migrations/0004_realtime_cron.sql` | Adds `rooms`, `players` and `votes` to the `supabase_realtime` publication and schedules the hourly cleanup. |
| `migrations/0013_redesign_release.sql` | **The redesign's half of the database, not on production yet.** Secret votes, how a round ended and what the Spy guessed, the fixes for BUG-21, 22, 25 and 27, and 28 locations instead of 33. **Ship it with the v1.4.0 client:** the new client's room fails without it, and once it runs a v1.2.x room stops updating live until it reloads onto the new client. There's no script to undo it. |

`0001` to `0004` are what production runs today. After the release, `0013` can be folded into
them too. The next new migration is `0014`.

## The old numbers

There were twelve files until 2026-12-24. Later ones replaced functions from earlier ones, so
the same function was written out up to four times. They were folded into the five above with
no change to what they build: the two versions were built side by side on a local Postgres and
compared object by object (tables, columns, grants, policies, views, functions, the realtime
feed and the cleanup job). Numbers `0005` to `0012` aren't used again, so an old number in the
docs or in git history always means the old file:

| Old file | What it did | Where it is now |
|---|---|---|
| `0005_clear_votes_on_new_game` | A new game clears the last game's votes (BUG-01) | `0003` |
| `0006_atomic_role_assignment` | Roles are dealt in one update, so realtime can't show who the Spy is (BUG-02) | `0003` |
| `0007_presence_host_failover` | Heartbeats, and a new host when the host goes quiet (BUG-03) | `0001`, `0002`, `0003` |
| `0008_away_players` | Away players, the Spy leaving, the 3-player minimum, clearer room codes (BUG-08, 10, 11, 17) | `0002`, `0003` |
| `0009_secret_votes` | Secret votes (D3), how the round ended, the Spy's guess | `0013` |
| `0010_name_rules` | Names that read as names (BUG-19) | `0003` |
| `0011_host_handover_and_stale_actions` | BUG-21, 22, 25 and 27 | `0013` |
| `0012_locations` | 28 locations instead of 33 | `0013` |

To read an old file as it was: `git show a3d287e:supabase/migrations/0009_secret_votes.sql`.

## How to apply

Run them in the Supabase **SQL editor**. What to run depends on the database:

| Database | Run |
|---|---|
| A new project | `0001` → `0002` → `0003` → `0004` → `0013`, in that order. Turn on **pg_cron** first (Database → Extensions): `0004` needs it |
| Production | `0013` only, at the moment the v1.4.0 client goes live. Nothing before that |
| `placeless-dev` | `0013` only, once. It got the same changes in pieces, as the old `0009` to `0012`, and `0013` brings it level whichever of them it has |

`0013` can be run again safely, and it runs as one transaction: if it stops with an error,
nothing has changed, so fix the cause and run it again.

**Once `0013` has run, don't run `0002`, `0003` or `0004` on their own.** They hold the versions
from before it: `0002` would let the browser read votes again, and `0004` would put votes back
in the realtime feed and bring back the old cleanup. If one is run by mistake, run `0013`
again.

The realtime edits assume the default `supabase_realtime` publication exists.

### Checking the names

Run this in the SQL editor after `0003`. It changes nothing: it calls the name check directly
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

### Checking `0013`

Run this in the SQL editor after `0013`. It only reads. Every row's **result** should match its
**expected**.

```sql
with draws as (select public._random_location() as place from generate_series(1, 5000)),
     code as (select proname, prosrc from pg_proc where pronamespace = 'public'::regnamespace)
select 'the browser can read votes' as "check", 'false' as expected,
       has_table_privilege('anon', 'public.votes', 'select')::text as result
union all
select 'votes is in the realtime feed', 'false',
       exists (select 1 from pg_publication_tables
                where pubname = 'supabase_realtime' and tablename = 'votes')::text
union all
select 'the browser can read is_spy, player_uuid or location', 'false',
       (has_column_privilege('anon', 'public.players', 'is_spy', 'select')
        or has_column_privilege('anon', 'public.players', 'player_uuid', 'select')
        or has_column_privilege('anon', 'public.rooms', 'location', 'select'))::text
union all
select 'the views have votes_cast and is_away', 'true',
       (select count(*) = 2 from information_schema.columns
         where table_schema = 'public'
           and (table_name, column_name) in (('rooms_public', 'votes_cast'),
                                             ('players_public', 'is_away')))::text
union all
select 'get_results returns the votes and how the round ended', 'true',
       (select prosrc like '%voter_id%' and prosrc like '%ended_by%'
          from code where proname = 'get_results')::text
union all
select 'leave_room hands over host in one guarded update', 'true',
       (select prosrc like '%for no key update skip locked%' and prosrc like '%is_host = false%'
          from code where proname = 'leave_room')::text
union all
select 'play_again stops if the room was not reset', 'true',
       (select prosrc like '%if not found then return%' from code where proname = 'play_again')::text
union all
select 'spy_guess refuses once the vote has started', 'true',
       (select prosrc like '%too late to guess%' from code where proname = 'spy_guess')::text
union all
select 'the browser can call the five functions this file changed or added', '5',
       (select count(*) from unnest(array['get_my_vote(uuid, text)', 'get_results(text)',
                 'leave_room(uuid, text)', 'play_again(uuid, text)',
                 'spy_guess(uuid, text, text)']) as f(name)
         where has_function_privilege('anon', to_regprocedure('public.' || f.name), 'execute'))::text
union all
select 'the browser can call resolve_votes or _random_location', 'false',
       (has_function_privilege('anon', 'public.resolve_votes(text)', 'execute')
        or has_function_privilege('anon', 'public._random_location()', 'execute'))::text
union all
select 'one cleanup job, and it skips rooms with someone there', 'true',
       (select count(*) = 1 and bool_and(command like '%player_presence%')
          from cron.job where jobname = 'cleanup-stale-rooms')::text
union all
select 'different locations picked', '28', count(distinct place)::text from draws
union all
select 'old locations still picked', '0', count(*)::text from draws
 where place in ('Embassy', 'Medieval Tournament', 'Ocean Liner', 'Polar Station', 'Theater',
                 'Movie Studio', 'Service Station')
union all
select 'rooms with players but no host', '0', count(*)::text from public.rooms r
 where exists (select 1 from public.players p where p.room_code = r.room_code)
   and not exists (select 1 from public.players p where p.room_code = r.room_code and p.is_host)
union all
select 'letters or numbers: ½, Ⓐ, Ⅷ', 'f, f, f',
       concat_ws(', ', '½' ~ '[[:alnum:]]', 'Ⓐ' ~ '[[:alnum:]]', 'Ⅷ' ~ '[[:alnum:]]');
```

The last row checks that the name forms and this database agree on what a letter is (BUG-26).
A different answer there breaks nothing: a rare name gets the server's message instead of the
form's.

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
- Who voted for whom is never readable while a vote is open (since `0013`): `votes` has no
  grants, and the votes reach the client only through `get_results`, once the round has ended.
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
| The spy leaves during the round or the vote | `players` | none | `leave_room` |

The round's clock running out doesn't end the round: `expire_timer` starts the vote. The
vote closes when everyone present has voted (`_resolve_if_all_voted`, from `cast_vote`),
after 5 minutes (`expire_vote`) or when the host closes it (`skip_vote`), and each of those
calls `resolve_votes`. (Until 2026-12-19 this table said the spy won when the clock ran
out; `expire_timer` has started the vote since the first version of `0003`.)
