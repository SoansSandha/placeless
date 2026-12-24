# Placeless — App Requirements Document

Last updated 2026-12-23 to match the rules the game enforces: the client on the `redesign` branch and migrations `0001`–`0011`.

---

## 1. Overview

Placeless is a free, browser-based multiplayer social deduction game inspired by the card game Spyfall (designed by Alexandr Ushan, published by Hobby World). No downloads, no accounts required to play. Each browser gets a private anonymous identity (a UUID) the first time it creates or joins a room, stored in the browser. Players pick a name when they create or join a room, join a shared room with a 4-character room code, and play in real time on their own phones, at one table or on a call.

A game is 1 to 10 rounds, set by the host. In each round one player is secretly the Spy; everyone else gets the same location. The Spy tries to work out the location; everyone else tries to find the Spy. Every player, the Spy included, can open the full list of locations during a round. Points carry across the rounds of a game, and the highest total wins the game. A game needs 3 players and a room holds up to 15.

---

## 2. Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19 with Vite 8 |
| Routing | React Router 7, declarative `<Routes>` / `<Route>` only (no loaders or actions) |
| Styling | Tailwind CSS v4 through its Vite plugin (no `tailwind.config.js`) |
| Motion | CSS transitions and keyframes only (no animation library) |
| Fonts | Archivo for words, IBM Plex Mono for data (codes, the clock, totals), from Google Fonts |
| Realtime + Database | Supabase (`@supabase/supabase-js` v2): PostgreSQL, Realtime, Row Level Security, database functions (RPCs), pg_cron |
| Hosting | Vercel, deployed from GitHub `main`, with Vercel Web Analytics and Speed Insights |
| Code Storage | GitHub |
| Auth | None — anonymous UUID identity via localStorage |

The browser uses the Supabase anon (publishable) key only. Every write goes through a database function (section 9).

The game room and the Supabase client are built into files of their own, so the site pages show without them. They start downloading once a page has loaded, and a room's own address requests them straight away.

---

## 3. Anonymous Identity System

Even though there are no accounts, every player needs a stable, unique identity so that:

- A player who refreshes mid-game is recognized as the same person and dropped back in
- Votes, roles, points and host privileges are tied to a real unique identifier, not a name
- The database functions can tell who is calling without a login

### How It Works

The first time a browser creates a room, joins a room or opens a room page, the client generates a **UUID v4** (`crypto.randomUUID()`) and stores it in `localStorage` under the key `placeless_player_id`. This UUID is the player's true identity for all database operations. It works like a password: every database function that acts for a player takes it and checks it.

```
localStorage key: placeless_player_id
value: e.g. "a3f8c21d-7b4e-4e09-91a0-df6e2c3b19aa"
```

- The UUID is **never shown to the user**, and other players can never read it (section 9)
- The UUID **persists across sessions** as long as the browser storage is not cleared
- The **name** is separate: chosen by the player and shown in the game. Names are unique within a room (section 13)
- If a player clears localStorage or uses a different browser or device, a new UUID is generated and they are treated as a new player

The client also stores the last name used under `placeless_player_name` and fills it in next time, and the theme the player picks under `placeless_theme`.

### Refresh / Reconnect Behaviour

When a player opens or refreshes `/room/:code`:
1. The app reads `placeless_player_id` from localStorage
2. It loads the room. If there is no room with that code (closed, or mistyped), the page says "Check the code", with boxes for another room code and a button to create a new room
3. It asks for the player's own row (`get_my_player`). If found, the player is dropped back into the current phase (lobby, round, vote or results) with their role, their vote and the round's result as they were
4. If the player has no seat in that room (a shared link, a new device, or a seat that was given away), they are sent to `/play/join?code=CODE` to join with a name

A player who still has a seat can also come back through Join in the same browser: `join_room` recognises the UUID and returns them to the room in any phase, without seating them twice.

While a room is open, the client:
- refetches when the tab becomes visible again or the device comes back online
- sends a heartbeat every 20 seconds and whenever the tab becomes visible (section 6, Away Players)
- shows "Reconnecting…" in the room bar while the realtime connection is down, and after 10 seconds a notice with a Reload button

---

## 4. URL Structure / Pages

| Route | Page | Description |
|---|---|---|
| `/` | Homepage | The entry ticket (create a room, or join one with a room code), a sample round, the 33 locations, who wins |
| `/play` | Play | The entry ticket on its own |
| `/play/join` | Join Room | Join with a room code. With `?code=XXXX` it shows that room's invite ticket |
| `/play/how-to-play` | Rules Page | The rules, step by step, with who wins and the edge cases |
| `/room/:code` | Game Room | Live game session — lobby → playing → voting → ended |
| `*` | Not found | "This page doesn't exist", boxes for a room code, and Back to home |

**Notes:**
- Every site page has the site header: the logo (→ `/`), How to play, Join a room, and the night/day switch
- Join a room in the header goes to `/play/join`, or jumps to the code boxes when the page already shows them
- `/play/join?code=XXXX` is where invites land. A room's own address (`/room/XXXX`) sends anyone without a seat there
- No `/login` route — accounts are out of scope

---

## 5. User Flow

### Creating a Room
1. On `/` or `/play`, the player enters a **name** and presses Create a room
2. The client checks the name (section 13) and sends the cleaned name
3. App reads or generates their `placeless_player_id` UUID from localStorage
4. `create_room` makes the room with a new **4-character room code** (e.g. `XKQT`) drawn from letters and numbers without O, 0, I or 1, and seats the player as the **host**
5. The player is taken to `/room/XKQT` — the lobby

### Joining a Room
1. The player enters a name and a room code on `/`, `/play` or `/play/join`, or opens an invite (`/play/join?code=XKQT`, or `/room/XKQT` without a seat). An invite shows the room's invite ticket: how many players are in (away players not counted), the rounds, the round length, the host and who's in. It asks only for a name
2. The client checks the name and the room code (section 13)
3. `join_room` checks, in this order:
   - The room exists ("Room not found")
   - If this UUID already has a seat in the room, it returns the room at once, in any phase
   - The name follows the name rules (section 13)
   - The room is in the lobby ("Game already in progress"). New players can only join between games
   - A name held by a player who is away is freed for the new player (usually the same person on another device)
   - A full room (15 players) frees the seat of the player who has been away longest. If nobody is away: "This room is full"
   - The name isn't taken in the room, ignoring case ("That name is taken in this room")
4. The player is seated as a regular player and taken to `/room/XKQT`
5. If a seat freed in step 3 was the host's, the earliest-joined player becomes host

If the room's game is under way, the invite ticket says so: "A game is on in this room. You can join when the host starts a new one."

### Lobby
- The room code is shown on the stub with **Share invite**: the phone's share sheet on touch screens, otherwise it copies the room's link
- Live list of all players as they join, with You, Host and Away tags
- The host sets **Round length** (3–15 minutes, default 8) and **Rounds** (1–10, default 5). Other players see "N min a round · N rounds, set by the host"
- The host can **Make host** another player from the player list (not a player who is away)
- The host sees **Start the round**, which can't be pressed until at least 3 players are here (away players don't count)
- Other players see "Waiting for <host> to start"

### Round Start
1. The host presses Start the round
2. `start_game` checks that the caller is the host, the room is in the lobby, and at least 3 players are here
3. In one step on the server: one Spy is chosen at random from the players who aren't away, every score and vote request is reset, the last game's votes are cleared, a location is chosen at random, and the round clock starts (`started_at = now()`). There is no ready-up step
4. Each player's role card starts covered. Pressing and holding it shows the secret:
   - **Players:** the location, with "Everyone but the Spy has this location."
   - **Spy:** "You're the Spy", with "Listen for the location in their questions."
   The card covers again on release, when it loses focus, or when the tab is hidden. A click (or a screen reader) shows it for 4 seconds

### Playing
- The round clock counts down for everyone (server-anchored, section 6). It turns coral in its last 30 seconds
- Players ask each other questions out loud, at the table or on a call. There is no chat in the app
- **Ask for a vote:** any player can ask, and press again to cancel. A vote starts once at least half the players who are here have asked (and at least one has). The status line shows who has asked and how many are needed. Away players don't count either way
- **Locations:** every player, the Spy included, can open the list of all 33 locations, with a filter. It is a sheet on phones and sits beside the players from 1024px wide
- **Guessing:** any player can pick a location and confirm it ("Lock in X?", "Lock it in"). Everyone sees the same "Locked in." for 4 seconds, so nobody's screen gives their role away. Only the Spy's confirm is sent. It ends the round at once, right or wrong
- When the round clock runs out, the vote starts. Running out of time doesn't end the round by itself
- The host has no extra controls during play

### Voting
- The vote starts when enough players have asked for one, or when the round clock runs out. The Locations list and guessing close
- The vote has its own clock: 5 minutes from the start of the vote, shown in the room bar
- Each player picks one other player (the Spy votes too; nobody can vote for themselves) and confirms "Vote for X?" A vote can't be changed
- **Votes are secret until the vote closes.** While it's open, everyone sees only how many have voted ("3 of 5 have voted"). Each player sees their own vote ("You voted for Sam"), which survives a refresh
- The vote closes when:
  - every player has voted (after the vote's first 30 seconds, players who are away aren't waited for), or
  - the 5 minutes run out, or
  - the host presses **Close the vote now** and confirms
- When the vote closes, the round ends (section 6, Win Conditions). There is no second vote in a round

### Results
- The verdict ticket. The round's votes are shown one at a time, 400ms apart (all within 4 seconds in a big room, all at once with reduced motion), then the verdict
- The headline is written for the reader, and it says how the round ended: by the vote, by the Spy's guess, or because the Spy left
- The ticket shows the Spy, the location, the Spy's guess with Right or Wrong when there was one, and each player's vote total
- When the Spy wins the round, the ticket is magenta
- Standings: every player's total, ranked (ties share a rank: 1, 1, 3), with You, Host and Away tags, and Winner on the last round
- On the last round, the ticket leads with the game's winner. Tied top scores share the win; if nobody scored, it says so
- The host sees **Next round**, or **New game** after the last round. Other players see "Waiting for <host> to start the next round" (or "a new game")
- Next round needs at least 3 players here (section 6, Player Count). When fewer than 3 players are left in the room, the host is offered New game instead, with "Fewer than 3 players are left, so this game can't go on. A new game lets others join." When 3 or more have a seat but fewer than 3 are here, Next round is shown disabled with the reason ("The next round needs 3 players: 2 here, 1 away.") and New game is offered beside it. Next round works again as soon as enough players are back
- **New game** (`play_again`) returns the room to the lobby with the same players: scores, roles and votes are cleared, the host can change the settings, and new players can join

### Leaving
- Leave is in the room bar on every phase
- In the lobby or on the results, the player leaves at once. During a round or a vote, a dialog asks first: "Leave this round?" (Stay / Leave room)
- Leaving deletes the player's seat, with their votes and any votes for them. They can come back only as a new player, which needs the room to be in the lobby
- If the host leaves, the earliest-joined remaining player becomes host, players who are away coming last (`0011`)
- **If the Spy leaves during a round or a vote, the round ends at once: the players win and nobody scores**
- If the last player leaves, the room is deleted
- With one player fewer, a vote request or a vote may now be complete, so the server checks both

---

## 6. Game Rules & Logic

### Role Assignment
- Exactly **one Spy** per round, chosen at random when each round starts, and never a player who is away. The Spy can change from round to round
- All other players get the same location
- Roles are assigned on the server, by `start_game` (round 1) and `next_round` (every later round). The Spy flag is written for every player in a single `UPDATE` (`is_spy = (id = <chosen Spy>)`), so each player row changes exactly once per round start
- `is_spy` can never be read by the browser. Each player learns only their own role, through `get_my_player`

### Locations
- 33 locations. The server picks one at random for each round (`_random_location`, `0003`). Each pick is independent, so a location can come up again in a later round
- The client keeps the same 33 in `src/data/locations.js` for the list players see. The two lists must stay identical
- **Every player, the Spy included, can open the full list during a round** (decision D4, as in Spyfall), so the Spy can study it without it being a tell
- The location is sent only to players who aren't the Spy, from the start of the round. The Spy sees it on the results
- The Spy's guess is compared with the location ignoring case and spaces at the ends

**Included locations:**

Airport, Bank, Beach, Casino, Cathedral, Circus, Coal Mine, Corporate Party, Cruise Ship, Embassy, Hospital, Hotel, Jail, Medieval Tournament, Military Base, Movie Studio, Museum, Ocean Liner, Passenger Train, Pirate Ship, Police Station, Polar Station, Restaurant, School, Service Station, Space Station, Spa, Sports Stadium, Submarine, Supermarket, Theater, University, Vineyard

### Timer
- The host sets the round length in the lobby: **3 to 15 minutes** in 1-minute steps (default 8)
- The round's start time (`started_at`) is stored in the `rooms` table when the round starts. Every client counts down from `started_at` + round length, corrected by the difference between its clock and the server's (`server_time`), so the clock stays in sync across devices and after a refresh
- When the clock reaches 0, a client calls `expire_timer`, and again every 5 seconds until the phase changes. The server starts the vote only if the time really is up, allowing 2 seconds for clock differences
- The vote has its own 5-minute clock from `voting_started_at`. When it runs out, `expire_vote` closes the vote the same way
- Running out of time never ends a round by itself: the round clock starts the vote, and the vote ends the round

### Win Conditions

| How the round ends | Winner | Points |
|---|---|---|
| The vote: the Spy has the most votes, and no one ties them | Players | 1 to each player who voted for the Spy |
| The vote: someone else has the most votes, the top is tied, or nobody voted | Spy | 1 to the Spy |
| The Spy guesses the location right | Spy | 1 to the Spy |
| The Spy guesses wrong | Players | Nobody |
| The Spy leaves during the round or the vote | Players | Nobody |

`resolve_votes` decides the vote, `spy_guess` the guess and `leave_room` the Spy leaving. Each records how the round ended (`ended_by`: `vote`, `guess` or `spy_left`) and the winner, and only acts while the round is still on, so two endings can't both count.

### Player Count
- At least **3 players here** (not away) to start a game or the next round. Otherwise: "You need at least 3 players here to start" or "You need at least 3 players here to start the next round"
- At most **15 players** in a room, away players included. A full room frees the seat of whoever has been away longest; if nobody is away, joining fails with "This room is full"
- Joining a room whose game is under way fails with "Game already in progress"

### Rounds and Scoring
- A game is 1 to 10 rounds (default 5), set by the host in the lobby
- Points carry across the rounds of a game (see Win Conditions). After the last round, the player with the most points wins the game; tied top scores share the win
- Starting a game (`start_game`) resets every score to 0. `next_round` keeps them
- The host starts each next round from the results. `next_round` needs the round to have ended, a round left to play, and at least 3 players here
- After the last round, the host's only way on is New game (`play_again`), which returns the room to the lobby

### Away Players
- Every browser with a seat calls `heartbeat` about every 20 seconds, and when its tab becomes visible again. The server records the time in `player_presence`
- A player is **away** when their last heartbeat was more than 90 seconds ago. A player with no heartbeat on record counts as here (an older client, or the moment after joining). 90 seconds is well above the throttling browsers apply to background tabs, so a player who only switches apps for a minute stays here
- Away players keep their seat and their points, and are tagged Away on the player list
- Being away changes:
  - **Starting:** away players don't count toward the 3 needed to start a game or a round, and are never chosen as the Spy
  - **Asking for a vote:** they don't count toward the half needed
  - **The vote:** it waits for them for its first 30 seconds only. A vote they cast still counts, and other players can still vote for them
  - **Seats:** in a full room, the seat of the player away longest goes to a new player who joins
  - **Names:** a new player can take an away player's name; the away player's seat is removed
  - **Host:** a host who is away is replaced (section 11)
- A returning player's next heartbeat makes them here again. Each heartbeat also re-checks the vote request and the vote, because a player becoming away can complete either

### Secret Votes
- The browser can't read the `votes` table, and it isn't on the realtime feed (`0009`)
- While a vote is open, every player sees only how many votes are in for this round (`rooms_public.votes_cast`), never who voted or for whom
- Each player can read their own vote for this round (`get_my_vote`)
- Once the round has ended, `get_results` returns every vote of the round in the order they were cast, and the results show them one at a time
- Casting a vote still updates the room row, so the realtime signal fires on every vote

---

## 7. Realtime Event Sync

The client joins one Supabase Realtime channel per room (`room:CODE`) and listens for row changes on `rooms` and `players` for that room code. A change is only a signal: the client then refetches what it shows through the safe views and functions (section 9), at most once every 150ms. Realtime payloads never carry a secret column. The client also refetches when the channel connects or reconnects, when its tab becomes visible, and when the device comes back online. The heartbeat (every 20 seconds) refetches the player list too, so Away tags stay current.

`votes`, `events` and `player_presence` are not on the realtime feed.

| Event | Signal | All Players See |
|---|---|---|
| Player joins the lobby | `players` insert | Player list updates live |
| Player leaves | `players` delete | Player list removes them; host passes on if needed; the round ends if they were the Spy |
| Host changes round length or rounds | `rooms` update | New settings shown to all |
| Host passes host (Make host) | `players` update | New host shown; host controls move to them |
| Host starts the game or the next round | `rooms` and `players` update | Everyone moves to the round; each player's own role card loads |
| A player asks for a vote, or cancels | `players` update | "Wants a vote" tags and the count update |
| Half the players here have asked, or the round clock runs out | `rooms` update | Everyone moves to the vote |
| A vote is cast | `rooms` update | "N of M have voted" updates; nobody sees who voted for whom |
| The vote closes, the Spy guesses, or the Spy leaves | `rooms` update | Everyone moves to the results, and the votes are revealed |
| Host starts a new game | `rooms` and `players` update | Everyone returns to the lobby, player list kept, scores cleared |
| A player becomes away, or comes back | None (heartbeat refetch) | The Away tag appears or goes within about 20 seconds |
| The host has been silent for 90 seconds | `players` update | Another player becomes host |

The `events` table keeps a log of what happened (section 8). The client doesn't read it.

---

## 8. Database Schema

### `rooms`

| Column | Type | Notes |
|---|---|---|
| `id` | uuid | Primary key |
| `room_code` | text | Unique, 4 characters, uppercase. Codes made since `0008` use `ABCDEFGHJKLMNPQRSTUVWXYZ23456789` (no O, 0, I or 1) |
| `status` | text | `lobby` / `playing` / `voting` / `ended` |
| `location` | text | The round's location. Set when each round starts, cleared by New game. Never readable by the browser |
| `timer_duration` | int | Round length in minutes, 3–15, default 8 |
| `round_count` | int | Rounds in a game, 1–10, default 5 |
| `current_round` | int | The round being played, from 1 |
| `winner` | text | `spy` / `players`, set when a round ends |
| `ended_by` | text | `vote` / `guess` / `spy_left`: how the round ended (`0009`). Returned by `get_results` |
| `spy_guess` | text | The location the Spy guessed, when the round ended on a guess (`0009`). Returned by `get_results` |
| `started_at` | timestamptz | When the round started; the round clock counts from it |
| `voting_started_at` | timestamptz | When the vote started; the vote clock and the 30-second wait for away players count from it |
| `created_at` | timestamptz | Auto |
| `last_activity_at` | timestamptz | Touched by game actions; used for cleanup (section 10) |

### `players`

| Column | Type | Notes |
|---|---|---|
| `id` | uuid | Primary key |
| `player_uuid` | uuid | The anonymous identity from localStorage. Never readable by the browser |
| `room_code` | text | Foreign key → rooms.room_code (cascade delete) |
| `username` | text | The cleaned name (section 13). Unique within a room ignoring case (unique index on `room_code, lower(username)`) |
| `is_host` | boolean | One host per room |
| `is_spy` | boolean | Never readable by the browser |
| `is_ready` | boolean | Left from the dropped ready-up step: reset to false each round and never set to true |
| `wants_vote` | boolean | The player has asked for a vote this round |
| `score` | int | Points this game, default 0 |
| `joined_at` | timestamptz | Auto — orders the player list and picks the next host |

`unique (player_uuid, room_code)`: one seat per browser per room.

### `votes`

| Column | Type | Notes |
|---|---|---|
| `id` | uuid | Primary key |
| `room_code` | text | Foreign key (cascade delete) |
| `round` | int | Round number within the game |
| `voter_id` | uuid | `players.id` of the player voting (cascade delete) |
| `accused_id` | uuid | `players.id` of the player voted for (cascade delete) |
| `created_at` | timestamptz | Auto — orders the reveal on the results |

`unique (room_code, round, voter_id)`: one vote per player per round. A room's votes are cleared when a new game starts. Never readable by the browser (`0009`).

### `events`

| Column | Type | Notes |
|---|---|---|
| `id` | uuid | Primary key |
| `room_code` | text | Foreign key (cascade delete) |
| `type` | text | `player_join`, `player_leave`, `game_start`, `vote_called`, `vote_uncalled`, `accusation` (a vote started from requests), `timer_end` (the round clock ran out and the vote started), `vote_cast`, `game_end` (the vote closed), `spy_guess`, `spy_left`, `host_transfer`, `host_failover` |
| `payload` | jsonb | `game_start` for round 1: `players`, `round`. `spy_guess`: `correct`. `host_failover`: `from`, `to` |
| `created_at` | timestamptz | Auto |

### `player_presence` (`0007`)

| Column | Type | Notes |
|---|---|---|
| `player_id` | uuid | Primary key, foreign key → players.id (cascade delete) |
| `last_seen_at` | timestamptz | The player's last heartbeat |

Private: the browser can't read or write it, and it isn't on the realtime feed. Only `heartbeat` writes it.

### Views

| View | Columns | Use |
|---|---|---|
| `players_public` | `id`, `room_code`, `username`, `is_host`, `is_ready`, `score`, `wants_vote`, `joined_at`, `is_away` | Always use it to list players |
| `rooms_public` | `id`, `room_code`, `status`, `timer_duration`, `round_count`, `current_round`, `winner`, `started_at`, `voting_started_at`, `created_at`, `last_activity_at`, `votes_cast` | Always use it to read a room |

Both run with the caller's privileges (`security_invoker`), so the column grants in section 9 apply. `is_away` comes from `player_is_away` (section 6) and `votes_cast` from `room_votes_cast`, a count that never says who.

---

## 9. Row Level Security (RLS) Policies

RLS is critical because Supabase exposes the database directly to the browser client. Without it, players could query other players' roles and cheat.

There is no Supabase auth, so policies can't use `auth.uid()`. Instead:

- **Reads** are open by row (`using (true)`), and secret columns are withheld with column grants, so they never reach the browser or a realtime payload
- **Writes** never come from the browser directly: there are no insert, update or delete policies. Every write goes through a `SECURITY DEFINER` database function that checks the caller's UUID

### What the browser can read

| Table | Readable | Hidden |
|---|---|---|
| `rooms` | Every other column, through `rooms_public` | `location`, `ended_by`, `spy_guess` |
| `players` | `id`, `room_code`, `username`, `is_host`, `is_ready`, `score`, `wants_vote`, `joined_at`, through `players_public` | `is_spy`, `player_uuid` |
| `votes` | Nothing (`0009`) | All of it |
| `events` | All rows | — |
| `player_presence` | Nothing | All of it |

Anyone can read a room's public columns and its player list without joining. The invite ticket does this.

### Secrets reach a player only through functions
- `get_my_player(uuid, code)`: the caller's own row, with `is_spy`, and `location` if the caller isn't the Spy and a round has started (`playing`, `voting` or `ended`). The Spy never gets the location from it
- `get_my_vote(uuid, code)`: the caller's own vote this round
- `get_results(code)`: the Spy, the location, the winner, how the round ended, the Spy's guess and every vote of the round — only once the round has ended

### Functions the browser can call

| Function | Who | When | What it does |
|---|---|---|---|
| `create_room` | Anyone | — | Makes a room and seats the caller as host |
| `join_room` | Anyone | Lobby (or the caller already has a seat) | Seats the caller (section 5) |
| `set_timer` / `set_rounds` | Host | Lobby | Round length 3–15 / rounds 1–10 |
| `start_game` | Host | Lobby, 3 players here | Deals roles and starts round 1 |
| `next_round` | Host | Results, a round left, 3 players here | Deals roles and starts the next round |
| `call_vote` | A seated player | Playing | Turns the caller's vote request on or off |
| `cast_vote` | A seated player | Voting | One vote for another player in the room |
| `skip_vote` | Host | Voting | Closes the vote now |
| `spy_guess` | The Spy | Playing; refused once a vote starts (`0011`) | Ends the round on a guess |
| `expire_timer` / `expire_vote` | Anyone | When time is up | Starts / closes the vote, if the server's clock agrees |
| `transfer_host` | Host | Any phase (the client offers it in the lobby) | Passes host to another player in the room |
| `promote_host` | A seated player | The room has no host | Makes the earliest-joined player host |
| `play_again` | Host | Results; does nothing in any other phase (`0011`) | New game: back to the lobby |
| `leave_room` | A seated player | Any phase | Removes the caller (section 5) |
| `heartbeat` | A seated player | Any phase | Records presence; may pass host on (section 11) |
| `get_my_player`, `get_my_vote`, `get_results`, `server_time` | — | — | Reads |
| `player_is_away`, `room_votes_cast` | — | — | Used by the views |

Internal, not callable by the browser: `_touch`, `_random_location`, `resolve_votes`, `_wants_vote_majority`, `_all_voted`, `_start_vote_if_called`, `_resolve_if_all_voted`, `_clean_name`.

---

## 10. Cleanup System

Without cleanup, the database will accumulate stale rooms, ghost players, and orphaned votes indefinitely. The following automated cleanup keeps things tidy.

### What Gets Cleaned Up

| Data | Cleanup Trigger |
|---|---|
| Rooms with `status = ended` | 2 hours after `last_activity_at` |
| Rooms stuck in `lobby` with no activity | 1 hour after `last_activity_at` |
| Rooms stuck in `playing` or `voting` (abandoned mid-game) | 4 hours after `last_activity_at` |
| Any of the three above with someone still there (a heartbeat in the last 10 minutes) | Kept (`0011`) |
| A room whose last player leaves | At once (`leave_room`) |
| Players, votes and events of a deleted room | Cascade delete when the room is deleted |
| A player's presence row | Cascade delete when the player is deleted |

### Implementation

A **Supabase scheduled cron job** (pg_cron, `0004`, latest in `0011`):

```sql
-- Run every hour
SELECT cron.schedule(
  'cleanup-stale-rooms',
  '0 * * * *',
  $$
    DELETE FROM rooms r
    WHERE (
      (r.status = 'ended' AND r.last_activity_at < now() - interval '2 hours')
      OR (r.status = 'lobby' AND r.last_activity_at < now() - interval '1 hour')
      OR (r.status IN ('playing', 'voting') AND r.last_activity_at < now() - interval '4 hours')
    )
    AND NOT EXISTS (
      SELECT 1 FROM players p JOIN player_presence pp ON pp.player_id = p.id
      WHERE p.room_code = r.room_code
        AND pp.last_seen_at >= now() - interval '10 minutes'
    );
  $$
);
```

Because all child tables (`players`, `votes`, `events`) have `ON DELETE CASCADE` on their `room_code` foreign keys, and `player_presence` on its `player_id`, deleting a room deletes all associated data.

### `last_activity_at` Updates

A new room starts with `last_activity_at = now()`. These touch it:
- A player joins or leaves
- The host changes the round length or rounds
- A round starts
- A player asks for a vote or cancels
- A vote starts, a vote is cast, a round ends
- Host changes hands (Make host, or a silent host replaced)
- The host starts a new game

Heartbeats don't touch it, because every player would then re-read the room every few seconds. The cleanup checks them separately, so a quiet room stays while anyone still has it open.

### localStorage Cleanup

The `placeless_player_id` in localStorage has no server-side expiry — it lives in the browser until cleared. This is intentional. There is nothing sensitive stored server-side against the UUID except game participation records, which are deleted with the room. The same goes for `placeless_player_name` and `placeless_theme`, which never leave the browser.

---

## 11. Host Promotion

The host sets up the game, starts each round and can close a vote. A room needs one at all times. Host changes hands in five ways, always inside a database function, never by a read-then-write from the client:

1. **Make host (by hand):** in the lobby, the host picks another player who isn't away. `transfer_host` demotes the caller only if they are host (`WHERE is_host = true`), then promotes the target only if not already host (`WHERE is_host = false`), in one transaction. If the target isn't in the room, the whole call is rolled back. Event `host_transfer`
2. **The host leaves:** `leave_room` makes the earliest-joined remaining player host, in one guarded update that does nothing while the room has a host (`0011`). Players who are away come last, and a player who is leaving at the same moment is passed over
3. **The host goes silent (automatic, `0007`):** when a heartbeat finds that the host hasn't sent one for more than 90 seconds, the server makes the earliest-joined player who is still sending heartbeats host. A per-room lock lets only one handover run at a time, the check is repeated under the lock, and the demote and promote use the same guards as `transfer_host`. A host with no heartbeat on record counts as present. Event `host_failover`
4. **The host's seat is freed by a join:** when `join_room` frees an away host's seat or name, it makes the earliest-joined player host, only while the room has no host
5. **Fallback:** a client that sees a player list with no host, and is itself the earliest-joined player, calls `promote_host`: one guarded update that only acts when the room has no host. A heartbeat also fills an empty host seat

---

## 12. Pages & Component Breakdown

### Site header and footer
- Header: the logo and wordmark (→ `/`), How to play, Join a room, and the night/day switch from 600px wide
- Footer: "© <year> Placeless · Inspired by Spyfall", a Source on GitHub link, the version and commit (`v<version> · <commit>`), and the night/day switch on phones
- Theme: night and day. It follows the device setting until the player picks one

### Homepage `/`
- The entry ticket: name and **Create a room**; a stub, "Got a code?", with 4 code boxes, "You'll join as <name>." and **Join the room**
- "Roles are dealt by the server, and each phone is sent only its own. Free for good, no accounts, no ads."
- "A round in thirty seconds": 4 steps, with a sample role card to press and hold
- "The 33 locations": the full list ("Everyone can open this list during a round")
- "Who wins a round?": the outcomes board (section 6, Win Conditions), points carrying over, ties sharing the win, and Read the full rules
- A compact entry ticket at the end

### Play `/play`
- The entry ticket on its own: create a room or join one. A name typed on the homepage carries over

### Join Page `/play/join`
- With a valid `?code=XXXX`: that room's invite ticket — Players (how many are in, away players not counted), Rounds, Round length, Host, and who's in (with Host and Away tags). It asks only for a name. If the room doesn't exist, or its game is under way, the ticket says so. "Create a new room instead" is always offered
- Without a code, or with a partial one: the entry ticket, with the code boxes focused and any partial code filled in
- Pasting a room link into the code boxes takes the room code out of it

### How to Play `/play/how-to-play`
- Six steps: Set up the game; Everyone gets a secret; Ask questions, give answers; The Spy can guess; Ask for a vote; Vote for the Spy. Edge cases sit beside them as notes: the Locations list, away players, ties and the new game
- "Who wins a round?" (the homepage's board) and points carrying over
- Start a game → `/play`

### Not found `*`
- "This page doesn't exist", boxes for a room code, and Back to home

### Game Room `/room/:code`
Single route, renders different UI based on `rooms.status`. Every phase has the room bar: Leave; "In the lobby" or "Room CODE"; "Round N of M" (and "Voting"); the clock (round or vote); and "Reconnecting…" while the connection is down. Phones first; from 1024px wide the round lays the Locations list open beside the players.

| Status | UI Rendered |
|---|---|
| `lobby` | Room code stub with Share invite; Round length and Rounds (host) or the settings as a line (others); Start the round (host) or "Waiting for <host> to start" (others); player list with Make host (host) |
| `playing` | Round clock; covered role card (press and hold); vote request line and Ask for a vote; Locations (a sheet on phones, beside the players from 1024px); guess stub ("Lock in X?"); player list with Wants a vote tags |
| `voting` | Vote clock; "N of M have voted"; player list to pick from; vote stub ("Vote for X?", then "You voted for X"); Close the vote now (host) |
| `ended` | Verdict ticket with the votes revealed one at a time; the Spy, the location and the guess; Next round or New game (host) or who everyone is waiting for (others); standings |

Other room screens:
- No room with that code: "Check the code", boxes for another room code, and Create a new room
- No seat in the room: sent to `/play/join?code=CODE`
- The Leave dialog, during a round or a vote

---

## 13. Validation Rules

| Field | Rule |
|---|---|
| Name | Cleaned first: invisible characters (soft hyphen, zero-width space, word joiner, byte-order mark, Hangul fillers) and text-direction controls are dropped, and every run of spaces, tabs or line breaks becomes one space, trimmed at the ends. Then it must be 2–20 characters, have at least one letter or number, and not be "You" in any case. Unique in the room, ignoring case. The client (`useRoom.js`) and the server (`_clean_name`, `0010`) apply the same rules; the client sends the cleaned name. The name fields stop at 20 characters, counting an emoji as one |
| Room code | Exactly 4 letters or numbers after trimming, auto-uppercased. The client accepts any letter or number, because codes made before `0008` can contain O, 0, I or 1; new codes never do |
| Room join | Room must exist. Status must be `lobby`, unless the browser already has a seat. At most 15 players (the longest-away seat is freed first) |
| Round length | 3–15 minutes. Host only, in the lobby |
| Rounds | 1–10. Host only, in the lobby |
| Start game | Host only, in the lobby, at least 3 players here |
| Next round | Host only, after a round, with a round left, at least 3 players here |
| Ask for a vote | During play only. Pressing again cancels |
| Vote | During a vote only. One per player per round, can't be changed, not for yourself, for a player in the room |
| Spy guess | The Spy only, during play, until a vote starts. The client offers only the 33 locations. Compared ignoring case |
| Close the vote | Host only |
| Make host | Host only. The client offers it in the lobby, for a player who isn't away |

The client shows the server's own rule messages (in its own words on the entry forms, e.g. "This room is full. A room holds 15 players.") and a general message for any other error. Raw error details are only logged.

---

## 14. Non-Functional Requirements

- **Mobile responsive** — most players will join on phones; all screens must be fully usable on small viewports
- **No page reload required** — all state changes arrive through Supabase Realtime (section 7)
- **Server-anchored timer** — the clocks are computed from `started_at` and `voting_started_at`, corrected for clock skew with `server_time`, so refreshing does not desync the countdown. The server decides when time is up
- **Graceful disconnection** — a player who drops becomes away after 90 seconds and stops holding the game up (section 6); a host who drops is replaced (section 11); a refresh drops the player back in (section 3)
- **No duplicate names per room** — checked on join, ignoring case, after cleaning, so names that differ only by invisible characters count as the same
- **Secrecy** — no other player's role, UUID or vote reaches a browser before the round ends, and the location reaches only the players who aren't the Spy (section 9)
- **Fast initial load** — no heavy assets; target < 2s to interactive on a standard connection. The game room and the Supabase client load in files of their own, and the fonts have size-matched stand-ins so the page doesn't move when they arrive
- **Room code collision handling** — `create_room` tries another code when one is taken, up to 25 times, then fails with "Could not generate a unique room code"
- **Night and day themes** — follow the device setting until the player picks one, applied before the page first paints
- **Reduced motion** — every motion has a reduced-motion version
- **Keyboard** — a whole game can be played with the keyboard alone

---

## 15. Out of Scope (v1)

- User accounts / login / profiles (unlikely to implement)
- In-app text (there might be chat later down the line)
- voice chat (this will never happen)
- Custom locations (host-created)
- Spectator mode
- Game history or statistics
- Multiple spies per round
- Mobile native app (web only)
- Paid features or ads (will never happen)
