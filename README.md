<div align="center">

# Placeless

**A free, browser-based multiplayer social deduction game — Spyfall, reimagined for the modern web.**

No accounts. No installs. Share a four-character room code and play.

[Live demo](https://placeless.vercel.app) · [Report an issue](https://github.com/SoansSandha/placeless/issues)

</div>

---

## What is it?

One player is secretly the **Spy**. Everyone else shares a secret **location**. Through
rounds of pointed questions, the group tries to expose the Spy — while the Spy tries to
blend in and deduce the location. It's a party game of bluffing and deduction, played on
a call or around one table, with everyone on their own phone or laptop.

- **3–15 players** per room
- **1–10 rounds** per game; points carry over from round to round, and the most points wins
- **28 locations**; every player, the Spy included, can see the full list during a round
- **Round timer** (3–15 min); when it runs out, the vote starts
- **Anyone can ask for a vote**: it starts once at least half the players have asked.
  Players who have been away for over 90 seconds aren't counted
- **Secret votes**: nobody sees who voted for whom until the round ends
- The **Spy can guess the location** at any time; a guess ends the round, right or wrong
- **Night and day themes** that follow the device until you pick one, built for phones and
  laptops, with a reduced-motion version of every movement

## Tech stack

| Layer | Choice |
|---|---|
| Framework | React 19 + Vite 8 |
| Routing | React Router 7 (declarative) |
| Styling | Tailwind CSS v4 (`@theme` tokens, class-based night and day themes) |
| Type | Archivo and IBM Plex Mono, from Google Fonts |
| Animation | CSS transitions and keyframes (no animation library) |
| Backend | Supabase — Postgres, Realtime, Row Level Security |
| Hosting | Vercel (auto-deploy from `main`) |
| Analytics | Vercel Web Analytics + Speed Insights |
| Auth | None — anonymous UUID in `localStorage` |

## How it works

The game is a state machine on `rooms.status`: **`lobby → playing → voting → ended`**,
looping across rounds. Clients subscribe to Supabase Realtime purely as a *signal to
refetch* — they never trust realtime payloads for anything secret.

### Security & anti-cheat model

There is no auth server; a player's identity is an unguessable UUID kept in their browser
(a bearer secret). Everything about keeping the game fair is enforced in the database:

- **Row Level Security + column-level GRANTs** hide the secret columns — `is_spy`,
  `location`, and `player_uuid` — so they never reach the client *or* a realtime payload.
  Rosters are read through `players_public` / `rooms_public` views that omit them.
- **Every mutation is a `SECURITY DEFINER` Postgres function (RPC)** authorized on the
  caller's bearer UUID. The anonymous client has no direct `INSERT`/`UPDATE`/`DELETE`.
- **Roles are assigned server-side only** — the client can never write `is_spy`.
- **Votes are secret** — the client can't read the `votes` table. During a round it sees
  only how many votes are in (`rooms_public.votes_cast`) and its own (`get_my_vote`); every
  vote is revealed by `get_results` once the round ends.
- **Names are checked on the server** as well as in the form: invisible characters are
  dropped, and a name needs 2 to 20 characters with at least one letter or number.
- **Race conditions are handled in SQL** — room joins, host promotion, and vote resolution
  use row locks / single-statement guards so concurrent clients can't corrupt state.
- **Timers are server-time-gated** — the countdown is anchored to the server clock, and
  expiry RPCs only fire once the server agrees the time has truly elapsed, so a fast local
  clock can't end a round early.

## Getting started

**Prerequisites:** Node 22, npm, and a free [Supabase](https://supabase.com) project.
`package.json` pins Node `22.x`, and version managers like nvm use that pin. If yours says
Node 22 isn't installed, run `nvm install 22`.

```bash
# 1. Install dependencies
npm install

# 2. Configure environment (see .env.example)
cp .env.example .env
#   VITE_SUPABASE_URL=...          your project URL
#   VITE_SUPABASE_ANON_KEY=...     the anon / publishable key (never the service_role key)

# 3. Apply the database migrations
#    First enable pg_cron (Database → Extensions). Then, in the Supabase SQL Editor,
#    run the files in supabase/migrations in order: 0001 → 0002 → 0003 → 0004 → 0013

# 4. Run it
npm run dev
```

| Command | Description |
|---|---|
| `npm run dev` | Start the Vite dev server |
| `npm run build` | Production build |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Lint with ESLint |

## Project structure

```
src/
  components/   Shared UI (SiteHeader, Footer, EntryTicket, InviteTicket, ThemeSwitch, room/*)
  hooks/        All Supabase access + app hooks (useGameRoom, useRoom, useRoomPreview, useTheme, ...)
  pages/        One file per route
  data/         Static data (locations)
  lib/          Supabase client init (loaded on demand), and small helpers
supabase/
  migrations/   Schema, RLS + column grants, SECURITY DEFINER RPCs, realtime + cleanup cron
```

Routes: `/` · `/play` · `/play/join` · `/play/how-to-play` · `/room/:code`

## Deployment

Deployed on **Vercel** from the `main` branch. A `vercel.json` rewrites all paths to
`index.html` so client-side routes (like shared `/room/:code` invite links) resolve on a
hard refresh. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in the Vercel project,
and apply the Supabase migrations to the same project the deployment points at. Preview
deployments read the Preview environment's values, so point them at a database that has the
migrations the previewed branch needs. Both values are built into the site, so a change takes
effect on the next deployment.

## License

[MIT](LICENSE). Inspired by Spyfall.

### Third-party design skills

Placeless is designed with the help of third-party AI agent skills. They're development
tools, not part of the deployed game, and they keep their own licenses: the MIT license
above doesn't cover them. Thanks to their authors.

| Skill | Author | License | In this repo |
|---|---|---|---|
| [Impeccable](https://github.com/pbakaus/impeccable) | Paul Bakaus | Apache-2.0 | copied into `.claude/skills/impeccable/` and `.claude/agents/` |
| [Skills for designers and engineers](https://github.com/emilkowalski/skills) | Emil Kowalski | MIT | copied into `.claude/skills/` |
| [taste-skill](https://github.com/Leonxlnx/taste-skill) | Leonxlnx | MIT | not copied in; installed as a Claude Code plugin |

Pinned versions and the full license texts are in
[.claude/skills/SOURCES.md](.claude/skills/SOURCES.md).
