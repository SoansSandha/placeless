# Placeless — Known Issues

_Statuses last updated: 2026-12-24, for the redesign release (the `redesign` branch with
migrations `0001`–`0004` and `0013`). The full review below was done on 2026-12-12, against `main` @
`0fc84f0`, the code then running in production._

**How this was reviewed.** Every file was read and every game flow traced through the
client hooks and the SQL functions. Lint and the production build were run (both pass). The
public pages were rendered at a real 375px phone width in headless Chrome. Supabase's
realtime docs and source were checked for how change events are delivered.
**Not done:** a live multiplayer playtest. There was no database access, so anything
marked _from code_ is a traced failure that has not been reproduced in a real game.

Line numbers below refer to `main` @ `0fc84f0`. The redesign rebuilt or removed several of
the files they point to (`Navbar.jsx` is gone, and `PlayHub.jsx`, `Lobby.jsx`, `Voting.jsx`
and `Results.jsx` were rewritten), so treat them as history.

> ⚠️ **This repo is public.** BUG-16 (open lobbies, no rate limits) is still open. Think
> before publishing its details. BUG-02's fix has been live since 2026-12-12.

**Migration numbers.** `0005` to `0012` below are the files as they were numbered at the time.
On 2026-12-24 they were folded into `0001`–`0004` and `0013`: the old `0009`, `0011` and `0012`
are now `0013_redesign_release.sql`. `supabase/README.md` → The old numbers has the full list.

## Summary

| ID | Severity | Issue | Area | Status |
|---|---|---|---|---|
| [BUG-01](#bug-01) | High | Votes from a previous game break voting in the next game | SQL | **Fixed**: 0005 confirmed live on production; merged to `main` (PR #13) |
| [BUG-02](#bug-02) | High | The Spy's identity leaks over realtime at round start | SQL | **Fixed**: 0006 live; confirmed in a live game (2026-12-13) |
| [BUG-03](#bug-03) | High | Room freezes if the host closes their tab | SQL + client | **Fixed**: live in v1.1.0; handover confirmed in a live game (2026-12-13) |
| [BUG-04](#bug-04) | High | Players who background the app miss phase changes | Client | Fixed, live in v1.1.0 |
| [BUG-05](#bug-05) | Medium | Player lists don't update when someone leaves | Client | Fixed, live in v1.1.0 |
| [BUG-06](#bug-06) | Medium | Navbar runs off the right edge on phones and screens under 1232px | UI | Fixed, live in v1.1.1 |
| [BUG-07](#bug-07) | Medium | How to Play page describes the wrong rules | Content | Fixed, live in v1.1.1 |
| [BUG-08](#bug-08) | Medium | Players who closed their tab stay in the room forever | SQL + client | Fixed, live in v1.2.0 (0008 + PR #24) |
| [BUG-09](#bug-09) | Medium | The previous round's results flash on the results screen | Client | Fixed, live in v1.1.0 |
| [BUG-10](#bug-10) | Low | If the Spy leaves mid-round, the round has no spy | SQL | Fixed, live in v1.2.0 (0008 + PR #24) |
| [BUG-11](#bug-11) | Low | Next round doesn't recheck the 3-player minimum | SQL | Fixed, live in v1.2.0 (0008 + PR #24) |
| [BUG-12](#bug-12) | Low | Error messages linger, show raw database text, and Leave ignores failures | Client | Fixed, shipped in v1.2.1 (PR #27, released in #29) |
| [BUG-13](#bug-13) | Low | Clicking Create changes the Join button to "Joining…" | UI | Fixed, shipped in v1.2.1 (PR #27, released in #29) |
| [BUG-14](#bug-14) | Low | A newly promoted host can see an outdated round length | UI | Fixed, shipped in v1.2.1 (PR #27, released in #29) |
| [BUG-15](#bug-15) | Low | Bold text is faked by the browser | UI | Fixed, shipped in v1.2.1 (PR #27, released in #29) |
| [BUG-16](#bug-16) | Low | Anyone can list open lobbies and join them; no rate limits | Security | Open, deferred on 2026-12-13 until there is real traffic or abuse |
| [BUG-17](#bug-17) | Low | Room codes contain look-alike characters | UX | Fixed, live in v1.2.0 (0008 + PR #24) |
| [BUG-18](#bug-18) | Low | Empty `.env.example`; out-of-date comment | Repo | Fixed, shipped in v1.2.1 (PR #27, released in #29) |
| [BUG-19](#bug-19) | Low | Names can print as nothing, look like another player's, or be "You" | SQL + client | **Fixed**: 0010 live on production (2026-12-19); the forms' matching check ships with the redesign |
| [BUG-20](#bug-20) | Low | The host is offered Next round when fewer than 3 players are present | Client | **Fixed** on `redesign` (2026-12-23); ships with the redesign |
| [BUG-21](#bug-21) | Low | Leaving hands over host with a read-then-write | SQL | **Fixed** in `0013`, on `placeless-dev` since 2026-12-23; production gets it at the release |
| [BUG-22](#bug-22) | Low | New game resets roles and scores even when the room isn't at the end of a game | SQL | **Fixed** in `0013`, on `placeless-dev` since 2026-12-23; production gets it at the release |
| [BUG-23](#bug-23) | Low | The lobby's − and + buttons are text characters used as icons | UI | **Fixed** on `redesign` (2026-12-23); ships with the redesign |
| [BUG-24](#bug-24) | Low | The Leave dialog says you can't rejoin "this round"; it's until a new game | Copy | **Fixed** on `redesign` (2026-12-23); ships with the redesign |
| [BUG-25](#bug-25) | Low | The server allows a guess during the vote and Make host outside the lobby; the game offers neither | SQL + client | **Settled** (2026-12-23): the guess is blocked in `0013`, on `placeless-dev`, with production at the release; Make host stays as it is |
| [BUG-26](#bug-26) | Low | The name fields and the server count a name's length and letters differently | Client | **Fixed** on `redesign` (2026-12-23); ships with the redesign |
| [BUG-27](#bug-27) | Low | A lobby where nobody acts for an hour is deleted with players still in it | SQL | **Fixed** in `0013`, on `placeless-dev` since 2026-12-23; production gets it at the release |
| [BUG-28](#bug-28) | Low | Unused CSS and a stale design brief left over from the redesign | Repo | **Fixed** on `redesign` (2026-12-23); ships with the redesign |

The fix plan for the High issues is in
[`superpowers/plans/2026-12-12-high-impact-bug-fixes.md`](superpowers/plans/2026-12-12-high-impact-bug-fixes.md).

---

## High

### BUG-01
**Votes from a previous game break voting in the next game** · SQL · _from code_

**What happens.** In the second game played in a room, voting is broken from round 1.
Every player who voted in game 1 shows as "Vote locked in", the tally shows old counts, and
nobody can vote. The host has to press "Skip & reveal now", and then game 1's votes decide
the round, awarding points nobody earned.

**Why.** Nothing ever deletes rows from `votes`, and votes are keyed by
`(room_code, round, voter_id)`. Both `start_game` and `play_again` reset
`rooms.current_round` to 1, so game 2's round 1 reuses game 1's key.
- The client filters votes by `round = current_round` and finds the old rows
  ([Voting.jsx:13-14](../src/components/room/Voting.jsx#L13-L14)).
- `cast_vote` silently ignores the new vote (`on conflict do nothing`), and its "everyone
  has voted" check can already be true
  ([0003_functions.sql:373-384](../supabase/migrations/0003_functions.sql#L373-L384)).

This happens in every round of game 2 onward, not just round 1.

**Reproduce.** Play a 1-round game to the end with votes cast → New Game → Start → call a vote.

**Status: fixed.** The fix is `supabase/migrations/0005_clear_votes_on_new_game.sql` (commit `3022ab2`).
- **Production:** confirmed on 2026-12-12. 0005 had already been run, and it was run again
  that day. `start_game` and `play_again` both clear votes, and no live vote has old votes
  mixed in.
- **Code:** merged to `main` in PR #13.
- **Not done:** a live playtest of two games in one room.

### BUG-02
**The Spy's identity leaks over realtime at round start** · SQL · _from code + Supabase docs_

**Status: fixed on production.** `0006_atomic_role_assignment.sql` was run on 2026-12-12.
`pg_proc` shows the single-update version of both functions, and no active room has a spy
count other than 1. The code shipped in PR #14 (v1.1.0). Confirmed in a live game on
2026-12-13: across a full New Game → Start, no WebSocket message matched
`is_spy|player_uuid|location`, including the `columns` metadata.

**What happens.** Any player can find out who the Spy is by watching the realtime
WebSocket in their browser's dev tools when a round starts.

**Why.** `start_game` first resets every player's row, then runs a **second** update on the
spy's row alone ([0003_functions.sql:180-182](../supabase/migrations/0003_functions.sql#L180-L182)).
`next_round` does the same ([:209-211](../supabase/migrations/0003_functions.sql#L209-L211)),
and so does the `start_game` in migration 0005. Every updated row sends a realtime event to
every player in the room. So every player gets one event, then the spy gets one more. Each
event includes the row's `id` and `username`. Even if `is_spy` itself is stripped from
the event, the extra event names the spy.

**Reproduce.** On any player's browser, open DevTools → Network → WS and watch the realtime
socket's messages. Host clicks Start. One `players` UPDATE arrives per player, then one
more. The username in that last one is the Spy.

**Fix direction.** Assign roles for the whole room in a single `UPDATE`
(`set is_spy = (id = v_spy)`), so every row produces exactly one identical-looking event.

**Related, still to verify:** whether the realtime events leave out the hidden columns
(`is_spy`, `player_uuid`, `rooms.location`). Supabase's Realtime source strips columns a
role isn't allowed to read ([walrus](https://github.com/supabase/walrus)), but this hasn't
been checked live. If those columns do come through, the leak is far worse: `player_uuid`
is each player's login secret.

### BUG-03
**Room freezes if the host closes their tab** · SQL + client · _from code_

**What happens.** If the host closes the tab, loses signal, or their phone dies, without
pressing Leave, nobody can start the game, start the next round, or skip a stuck vote. The
remaining players see "Waiting for the host…" forever and have to make a new room. The
requirements doc says a host who drops should be replaced by the next player.

**Why.** Host is only handed over inside `leave_room`, which runs only when someone presses
Leave ([0003_functions.sql:509-533](../supabase/migrations/0003_functions.sql#L509-L533)).
The automatic takeover (`promote_host`, called from
[useGameRoom.js:131-139](../src/hooks/useGameRoom.js#L131-L139)) only runs when **no**
player row has `is_host`. A host who disappears without pressing Leave still has their row,
so it never runs. The app has no way to tell that a player has gone.

**Reproduce.** Three players in a lobby → the host closes their tab → no one can start.
The same happens on the results screen between rounds.

**Fix direction.** A heartbeat stored in the database, plus an automatic host handover on
the server when the host has been silent too long. See the plan.

**Status: fixed.** `0007_presence_host_failover.sql` (production, 2026-12-12) plus the
20-second client heartbeat (PR #16, live in v1.1.0). Confirmed in a live game on 2026-12-13:
the host closed their tab and host passed to the next player. Note that the vanished player
stays seated and still counts toward vote totals (BUG-08).

### BUG-04
**Players who background the app miss phase changes** · Client · _from code + realtime-js source_

**Status: fixed, live in v1.1.0.** PR #15 (`fix/realtime-resync`), released through PR #17.
The same PR fixes BUG-05 and BUG-09. Not yet tested on purpose in a live game.

**What happens.** A player who switches apps (typically to the video call), locks their
phone, or briefly loses signal can come back to an old screen. They might still see the
lobby after the game started, or Playing while everyone else is voting. They stay stuck
until some later event happens to refresh them. During a vote that can be the whole vote,
because vote events only re-fetch votes, not the room
([useGameRoom.js:111-113](../src/hooks/useGameRoom.js#L111-L113)).

**Why.** Realtime is only used as a "something changed, re-fetch" signal, and changes made
while the connection was down are never replayed. The client:
- doesn't re-fetch when the channel reconnects (`.subscribe()` is called with no status
  callback, [useGameRoom.js:114](../src/hooks/useGameRoom.js#L114));
- doesn't re-fetch when the tab becomes visible again or the network comes back;
- has the same gap at page load: changes between the first fetch and the subscription
  becoming live are missed.

**Reproduce.** Two browsers. In B, DevTools → Network → set to Offline. In A (host), start
the game. Wait 10 seconds, then set B back online. B stays in the lobby.

**Fix direction.** Re-fetch everything whenever the channel reports `SUBSCRIBED` (this
fires again on every automatic reconnect), when the tab becomes visible, and when the
browser comes back online.

---

## Medium

### BUG-05
**Player lists don't update when someone leaves** · Client · _from code + Supabase docs_

**What happens.** When a non-host presses Leave, everyone else still sees them in the
player list. The counts ("4 / 15", "Call a Vote (x/total)", "votes/players") are wrong, and
the departed player can still be picked in a vote, which then fails with "That player is
not in this room".

**Why.** Leaving deletes the player's row. Supabase doesn't send delete events to
subscriptions filtered by a column, and this app filters by `room_code`
([Supabase docs](https://supabase.com/docs/guides/realtime/postgres-changes)). `leave_room`
also bumps the room's activity time, which does send a room event. But the room-event
handler re-fetches only the room, your own player and the results, never the player list
([useGameRoom.js:99-107](../src/hooks/useGameRoom.js#L99-L107)). A host leaving does
refresh everyone, because handing over host updates the new host's row.

**Fix direction.** Covered by the BUG-04 fix, if every event leads to a full re-fetch.
**Status:** fixed, live in v1.1.0 (PR #15).

### BUG-06
**Navbar runs off the right edge on phones and screens under 1232px** · UI · _confirmed by rendering_

**What happens.** At a real 375px width the navbar spans x = 16–391px, so it runs 16px past
the screen edge. "Play Now" is clipped and wraps onto two lines, and "Rules" sits against
the logo. At 1024px the nav's right corner is cut off. It affects every page, including the
game room.

**Why.** `fixed top-4 left-4 right-4 … w-full max-w-[1200px] mx-auto`
([Navbar.jsx:11](../src/components/Navbar.jsx#L11),
[GameRoom.jsx:30](../src/pages/GameRoom.jsx#L30)). `w-full` makes the nav as wide as the
whole screen, which overrides `right-4`. So below 1232px it starts 16px in and overflows by
16px.

**Fix direction.** Drop `w-full`, letting `left-4 right-4` set the width. On small screens,
tighten the padding and keep "Play Now" on one line.

**Status:** fixed, live in v1.1.1 (PR #20, released through #23; checked on a phone 2026-12-13). Removing `w-full` alone wasn't enough on
phones, so below 768px the links move into a hamburger menu, as `DESIGN.md` asks for. The
game room bar gets the width fix, tighter padding, and a Leave button padding override that
now applies (`max-sm:px-4!`).

### BUG-07
**How to Play page describes the wrong rules** · Content · _from code_

**What happens.** The live rules page ([HowToPlay.jsx:9-37](../src/pages/HowToPlay.jsx#L9-L37))
tells players:
- "Any player can call a vote at any time." In fact a vote starts only once **at least half
  the room** has called for one.
- "The round ends … when the timer runs out." In fact the timer running out **starts a
  vote** (5 minutes), and the Spy wins only if that vote misses.

It also never mentions multiple rounds, scoring, or that a wrong guess by the Spy hands the
round to the players (with no points to anyone).

**Fix direction.** Rewrite the page to match the rules the database enforces
(`supabase/migrations/0003_functions.sql`).

**Status:** fixed, live in v1.1.1 (PR #21, released through #23). Also found: `spy_guess` accepts a guess
during the vote, but the game screen only shows the guess button before the vote. The page
describes what players can actually do.

### BUG-08
**Players who closed their tab stay in the room forever** · SQL + client · _from code_

**What happens.** Someone who closes their tab instead of pressing Leave stays seated until
the room is cleaned up hours later. They still count toward:
- the half-room vote threshold, so votes are harder to call;
- "everyone has voted", so every vote waits out the full 5-minute clock unless the host skips;
- the 15-player cap.

Their username stays taken, so they can't rejoin under it from another device. There's no
way to remove them.

**Why.** Same root cause as BUG-03: the server has no idea who is still connected.

**Fix direction.** Reuse the heartbeat from the BUG-03 fix: leave silent players out of vote
totals, and optionally clear them out of lobbies.

### BUG-09
**The previous round's results flash on the results screen** · Client · _from code_

**What happens.** At the end of round 2 and later, the results screen briefly shows the
**previous** round's spy, location and winner, until the new results arrive.

**Why.** The stored `results` are never cleared between rounds, and
[Results.jsx:8](../src/components/room/Results.jsx#L8) shows whatever is stored as soon as
anything is there.

**Fix direction.** Clear `results` whenever the room isn't in `ended`.
**Status:** fixed, live in v1.1.0 (PR #15).

---

## Low

<a id="bug-10"></a>**BUG-10 · If the Spy leaves mid-round, the round has no spy.**
`leave_room` doesn't handle this case. The round carries on, and any vote then counts as a
spy win where nobody scores. Results say "The spy was the Spy" because the username fallback
kicks in. ([0003_functions.sql:509](../supabase/migrations/0003_functions.sql#L509),
[:285](../supabase/migrations/0003_functions.sql#L285))

<a id="bug-11"></a>**BUG-11 · Next round doesn't recheck the 3-player minimum.**
`next_round` checks the room status but not the player count, so play can continue with 2
people after others leave.
([0003_functions.sql:196-207](../supabase/migrations/0003_functions.sql#L196-L207))

<a id="bug-12"></a>**BUG-12 · Error messages linger, show raw database text, and Leave ignores failures.**
- `actionError` is only cleared by the next action, so e.g. "Voting is not active" stays on
  the results screen ([useGameRoom.js:142-151](../src/hooks/useGameRoom.js#L142-L151),
  [GameRoom.jsx:90-92](../src/pages/GameRoom.jsx#L90-L92)).
- `error.message` is shown to players as-is, which breaks the CLAUDE.md rule for anything
  other than the friendly `raise exception` messages.
- `leaveRoom` sends the player to `/play` even if `leave_room` failed, leaving them seated as
  an invisible player (see BUG-08) ([useGameRoom.js:184-187](../src/hooks/useGameRoom.js#L184-L187)).
- The automatic `promote_host` call never checks for errors.

<a id="bug-13"></a>**BUG-13 · Clicking Create changes the Join button to "Joining…".**
Both cards share one `loading` flag from `useRoom`
([PlayHub.jsx:12](../src/pages/PlayHub.jsx#L12), [:105](../src/pages/PlayHub.jsx#L105),
[:146](../src/pages/PlayHub.jsx#L146)).

<a id="bug-14"></a>**BUG-14 · A newly promoted host can see an outdated round length.**
The lobby sliders keep their value from when the page loaded
([Lobby.jsx:15-21](../src/components/room/Lobby.jsx#L15-L21)). A player who becomes host
after the old host changed a setting sees the old value until they drag the slider.

<a id="bug-15"></a>**BUG-15 · Bold text is faked by the browser.**
Inter is loaded at weights 300 and 400 only ([index.html:10](../index.html#L10)), but the UI
uses `font-medium`/`bold`/`black` (500/700/900) throughout.

<a id="bug-16"></a>**BUG-16 · Anyone can list open lobbies and join them; no rate limits.**
`rooms` and `players` can be read by anyone
([0002_security.sql:21-22](../supabase/migrations/0002_security.sql#L21-L22)), and the public
API key ships in the site's code. So anyone can list every room code in `lobby` and join
strangers' games, or fill them with bots. `create_room` / `join_room` have no rate limit.
No game secrets leak this way.

<a id="bug-17"></a>**BUG-17 · Room codes contain look-alike characters.**
Codes use `A–Z0–9` ([0003_functions.sql:28](../supabase/migrations/0003_functions.sql#L28)),
so O/0 and I/1 get confused when codes are read out over voice.

<a id="bug-18"></a>**BUG-18 · Empty `.env.example`; out-of-date comment.**
`.env.example` is empty (CLAUDE.md says it should list the variable names with blank
values), and [useRoom.js:7](../src/hooks/useRoom.js#L7) still says the cap is 10 players.

<a id="bug-19"></a>**BUG-19 · Names can print as nothing, look like another player's, or be "You".**
Found by the worst-case run of Task 5.2 (`/break-ui`, 2026-12-19). A name only had to be 2
to 20 characters once the spaces at its ends were trimmed. So zero-width spaces or Hangul
fillers made a name that prints as nothing; "Sam" plus a zero-width space passed the
duplicate check against "Sam"; direction controls could flip the text around a name; and a
player called "You" made lines like "You voted for Sam" read wrong for everyone else.
**Fixed:** `0010_name_rules.sql` (production and `placeless-dev`, 2026-12-19) cleans every
new name in `create_room` and `join_room`: it drops invisible characters and direction
controls, makes each run of spaces one space, and requires 2 to 20 characters, at least one
letter or number, and not "You". The forms apply the same rules before sending
(`normaliseName` and `nameError` in `useRoom.js`, on `redesign`, shipping with the
release). Names already in a room were left as they were. What the forms still count
differently from the server was BUG-26.

BUG-20 to BUG-28 were found on 2026-12-19, while DESIGN.md was regenerated and
`docs/placeless-requirements.md` was checked against the code, and settled on 2026-12-23.
None had been seen in a game. The four SQL fixes are in one migration,
`0011_host_handover_and_stale_actions.sql`. It was tested on a local Postgres 17 with
`0001`–`0010` under it, before and after, with stand-ins for Supabase's realtime publication
and pg_cron. It ran on `placeless-dev` on 2026-12-23 and goes on production at the release.

<a id="bug-20"></a>**BUG-20 · The host is offered Next round when fewer than 3 players are present.**
The verdict ticket decided between Next round and New game by counting every seated player,
but `next_round` counts only the players who aren't away (`0008`). With away players in the
room, the host could press Next round and get "You need at least 3 players here to start the
next round".
**Fixed** in `Results.jsx`: with 3 or more seated but fewer than 3 here, Next round stays in
its place but is disabled, a line says why ("The next round needs 3 players: 2 here, 1
away."), and New game is offered under it. It comes back by itself when someone returns.
Next round isn't swapped for New game, because a player dropping off could then turn the
button under the host's finger into the one that clears the points.

<a id="bug-21"></a>**BUG-21 · Leaving hands over host with a read-then-write.**
`leave_room` read whether the leaving player was host, then promoted the earliest-joined
player in a separate `UPDATE` with no `is_host = false` guard. CLAUDE.md forbids a
read-then-write for host promotion.
**What it did.** This entry used to say it could leave two hosts. Testing never produced
that. It left the room with **no** host: if the next player in line was leaving at the same
moment, host went to a row about to be deleted. With six players leaving together, nearly all
of 120 test rooms ended with no host, until a heartbeat or another player's browser filled
the seat. It could also pick a player who was away.
**Fixed** in `0011`: one guarded `UPDATE` that does nothing while the room has a host, puts
away players last, and passes over anyone whose row is being changed at that moment. After
it, both stress tests (120 rooms each) always ended with exactly one host, with no
deadlocks. It doesn't take the failover's lock, as this entry first suggested: tested, and
the two deadlocked.
**Left as is:** Make host given to a player who is leaving at that same moment could still
leave the seat empty until the next heartbeat (from code, not tested).

<a id="bug-22"></a>**BUG-22 · New game resets roles and scores even when the room isn't at the end of a game.**
`play_again` (`0005`) reset the room and its votes only when a round had ended, but reset
every player whatever the room's state. A stale or repeated New game press that landed during
a round cleared the Spy and everyone's points.
**Fixed** in `0011`: the players are reset only when the room was.

<a id="bug-23"></a>**BUG-23 · The lobby's − and + buttons are text characters used as icons.**
The round-length and rounds buttons printed the characters "−" and "+". DESIGN.md's Don'ts
forbid Unicode characters as icons.
**Fixed** in `NumberSetting.jsx`: the marks are drawn as an inline SVG in the button's colour.
The labels for screen readers ("Fewer minutes", "More rounds") are unchanged.

<a id="bug-24"></a>**BUG-24 · The Leave dialog says you can't rejoin "this round"; it's until a new game.**
`join_room` admits a new player only while the room is in its lobby, so a player who leaves
can't come back until the host starts a new game, which can be several rounds later.
**Fixed** in `LeaveConfirm.jsx`: "You'll leave the room and can't rejoin until the host starts
a new game."

<a id="bug-25"></a>**BUG-25 · The server allows a guess during the vote and Make host outside the lobby; the game offers neither.**
- **The guess: blocked.** `spy_guess` (`0009`) accepted a guess during the vote, which the
  game never offers and the rules page rules out ("Until a vote starts"). A Spy could have
  done it from the browser's console. With `0011` the server refuses: "The vote has started,
  so it's too late to guess".
- **Make host: left as it is.** `transfer_host` (`0003`) accepts any phase, and the game
  offers it only in the lobby. Only the host can call it and it gives nobody an advantage,
  so it's closed as intended.

<a id="bug-26"></a>**BUG-26 · The name fields and the server count a name's length and letters differently.**
The fields' `maxLength` of 20 counted UTF-16 units, so an emoji took 2 of the 20 and a name
with emoji in it stopped short of what the server allows. The forms' test for a letter or
number also differed from the server's (`[[:alnum:]]`) on rare characters such as "½".
**Fixed** in `useRoom.js` (`nameMaxLength`, `nameError`): the fields stop at 20 characters
however many units each takes, and the letter test uses the classes the server's does
(`\p{L}` and `\p{Nd}`), so "½", "Ⓐ" and "Ⅷ" alone aren't enough for either. Checked against
`placeless-dev` on 2026-12-23 (`supabase/README.md` → Checking `0013`, last row), and for every
character on a local Postgres with the same rules: only letters newer than that Postgres differ.

<a id="bug-27"></a>**BUG-27 · A lobby where nobody acts for an hour is deleted with players still in it.**
The hourly cleanup (`0004`) went by the room's last activity, which heartbeats don't touch, so
a group that sat in the lobby for an hour lost the room while everyone was on the page.
**Fixed** in `0011`: the cleanup leaves any room where someone's browser has checked in within
the last 10 minutes, in every phase. Empty rooms still go on the old schedule. The
closed-room page now says "Rooms close when their last player leaves, or after an hour or
more with nobody there."

<a id="bug-28"></a>**BUG-28 · Unused CSS and a stale design brief left over from the redesign.**
**Fixed:** the `.tnum` class and the four stand-in `@font-face` rules for Archivo at 700 and
70% width are gone from `src/index.css`. The font-swap check from Task 4.7 was rerun on Slow
4G at 375 and 1440px: nothing moves when the fonts arrive. The redesign's brief
(`.impeccable/surfaces/src-pages-home-jsx.md`) no longer describes the serial numbers, the
tilt or a second name field.

---

## Still to verify
- **The `anon` select checks on production** (`supabase/README.md` → Verify): the
  realtime half of the secrecy check passed in a live game on 2026-12-13, but the direct
  reads haven't been run. After `0013` runs at the release, `select * from votes` as `anon`
  must fail too.
- **A live playtest of the untested paths:** two games in a row in one room (BUG-01's fix),
  a player who backgrounds the app mid-round (BUG-04) and a refresh mid-game. These are on
  the redesign's real-device list (Task 5.4).
- Production runs what `0001`–`0004` create; `0013` (secret votes, the fixes for BUG-21, 22, 25 and
  27, and the shorter list of locations) goes live with the redesign's client (Task 5.6 of the
  redesign plan). It still has to run once on `placeless-dev`.

## Checked and working

- **Realtime column secrecy** (checked live 2026-12-13): no WebSocket message carries `is_spy`,
  `player_uuid` or `rooms.location`, not even in the `columns` list. The column grants in
  `0002` really do strip them from realtime payloads.

- **Realtime publication on production** (checked 2026-12-12): `rooms`, `players`, `votes` and
  `events`. `player_presence` is correctly absent. `events` isn't added by any migration (it was
  added in the dashboard), but no event payload holds a secret and the app never subscribes to it.
  `0013` takes `votes` out of the publication when it runs: votes become secret, so during
  a round the browser sees only how many are in (`rooms_public.votes_cast`) and its own
  (`get_my_vote`), and `get_results` reveals every vote once the round ends.
- `npm run lint` is clean and `npm run build` passes with no size warning (2026-12-19, on
  `redesign`): the main file is 292 kB (91 kB gzipped), with the game room and the Supabase
  client split into files of their own (Task 4.8).
- The client's location list and the database's match exactly: 33 each on v1.2.1, and 28 each on
  `redesign` with `0013` (checked on a local Postgres, 2026-12-23).
- Every page and room state fits a 320px screen with no sideways scroll, in both themes (the
  redesign's Tasks 5.1 and 5.2, 2026-12-14 and 2026-12-19).
- Timer expiry is gated by the server clock with a 2-second grace period. The client
  corrects for clock skew and retries every 5 seconds at 00:00.
- Joining, casting votes, calling a vote and resolving a vote lock the room row, so
  simultaneous actions can't corrupt state. Vote ties correctly go to the Spy.
- Host handover (`transfer_host`) happens in one transaction, so a room can't end up with no
  host through it.
