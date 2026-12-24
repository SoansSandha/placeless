# Placeless — Agent Briefing

Placeless is a free browser-based multiplayer social deduction game inspired by the card game Spyfall (designed by Alexandr Ushan, published by Hobby World). One player is secretly the Spy; everyone else knows the shared secret location. The Spy tries to deduce the location from conversation; everyone else tries to expose the Spy.

---

## Read These First

Before doing any work, read all three documents in full. **Do not write any code until you confirm you have read all three.**

- **Requirements:** `docs/placeless-requirements.md` — game rules, user flows, database schema, RLS, cleanup system, all page and component specs
- **Design system:** `DESIGN.md` — colors, typography, spacing, components, responsive rules
- **Hosting:** `docs/placeless-hosting.md` — stack overview, environment variables, deployment workflow

If anything in this file conflicts with `docs/placeless-requirements.md`, the requirements doc wins. If anything conflicts with `DESIGN.md`, DESIGN.md wins for all visual decisions.

---

## Tech Stack

- React 19 + Vite 8
- React Router 7, declarative only (use `<Routes>` / `<Route>` — no data-router loaders/actions)
- Tailwind CSS v4 (Vite plugin; tokens in `src/index.css`, no `tailwind.config.js`)
- Motion in CSS only (transitions and keyframes); no animation library
- Supabase (`@supabase/supabase-js` v2) — database, realtime, RLS
- Vercel — hosting (deploy from GitHub)

---

## File Structure

Do not create folders outside this structure without being explicitly asked.

```
src/
  components/     # Shared UI components (named exports, PascalCase)
  hooks/          # All Supabase calls live here (camelCase, use- prefix)
  pages/          # One file per route (default exports, PascalCase)
  data/           # Static data only (e.g. locations.js)
  lib/            # supabase.js (client init), and small helpers with no React in them
```

The game room and the Supabase client load in files of their own (`src/lib/deferred.js`,
Task 4.8), so the site pages show without them. Don't import `lib/supabase.js` or
`pages/GameRoom.jsx` statically from anything a site page uses; go through `deferred.js`.

---

## Design Token → Tailwind Translation

`DESIGN.md` names its tokens like `{colors.coral}` and `{rounded.control}`. These are not
code. Tasks 2.3–2.5 of the redesign plan put them into `index.html` and `src/index.css`
(2026-12-13), so the classes below exist. Use them in new and rebuilt screens only.

Tailwind builds CSS only from class names in `index.html` and `src/` (`source(none)` and two
`@source` lines at the top of `src/index.css`). Naming a class in a doc doesn't add it to the
bundle.

### Colours
Two kinds, both in `src/index.css`:
- **Paper** colours are plain `@theme` tokens. They are the same in both themes.
- **Counter** colours are `@theme inline` tokens that read a CSS variable, which the theme
  sets to its night or day value. The theme follows the device setting until the player
  picks one (D8).

Tailwind's default palette is cleared (`--color-*: initial`), keeping only `white`, so
`bg-yellow` can only mean the ticket yellow. The old purple tokens were removed in Task 4.4.

**Paper (same in both themes)**

| Token | Hex | Tailwind | Job |
|---|---|---|---|
| `{colors.coral}` | `#ff6b4a` | `bg-coral` | You and your secret; the homepage ticket |
| `{colors.coral-hatch}` | `#e5543a` | (inside the cover utility) | The cover's hatching only |
| `{colors.yellow}` | `#ffc83d` | `bg-yellow` | The vote; the homepage stub; text selection |
| `{colors.magenta}` | `#f96bee` | `bg-magenta` | The Spy's side after a round: the verdict ticket when the Spy wins, the "Spy wins" stamp. Never during a round |
| `{colors.ink}` | `#17204a` | `text-ink` / `bg-ink` / `border-ink` | Printed on coral, yellow, magenta or white; the secret's field |
| `{colors.ink-hover}` | `#26306a` | `hover:bg-ink-hover` | Ink button under a fine pointer |
| `{colors.ink-on-stock}` | `#3a1f2a` | `text-ink-on-stock` | Secondary text on coral, yellow or magenta |
| `{colors.quiet-on-ink}` | `#a9b1e0` | `text-quiet-on-ink` | Hint line inside the navy secret field |
| `{colors.white}` | `#ffffff` | `bg-white` / `text-white` | Text-input fill; the secret on the navy field |
| `{colors.placeholder}` | `#5b6488` | `placeholder:text-placeholder` | Placeholder inside a white input |

**Counter (night / day)**

| Tokens | Night | Day | Tailwind | Job |
|---|---|---|---|---|
| `{colors.counter}` / `-day` | `#17204a` | `#d7ddf3` | `bg-counter` | Ground of every page and sheet |
| — | `#ffffff` | `#17204a` | `text-on-counter` | Text printed straight on the counter |
| `{colors.row}` / `-day` | `#222c5e` | `#f2f4fc` | `bg-row` | Resting player rows, tiles, options |
| `{colors.row-hover}` / `-day` | `#2b3670` | `#e8ecfa` | `hover:bg-row-hover` | Row under a fine pointer only |
| `{colors.row-away}` / `-day` | `#1b2453` | `#e4e8f7` | `bg-row-away` | An away player's row |
| `{colors.perforation}` / `-day` | `#2e3a75` | `#a9b3dc` | (inside the perforation utility) | Punched holes on the counter |
| `{colors.quiet}` / `-day` | `#a9b1e0` | `#47528c` | `text-quiet` | Secondary text on the counter |
| `{colors.outline-quiet}` / `-day` | `#4a5596` | `#66719f` | `border-outline-quiet` | Quiet button border |
| — | `#ffc83d` | `#17204a` | `text-vote-print` / `border-vote-print` | Vote button at rest; vote status (by day on a `bg-yellow` label) |
| `{colors.coral}` / `{colors.coral-print-day}` | `#ff6b4a` | `#a82f17` | `text-coral-print` / `border-coral-print` | Guess button; the timer's last 30 seconds |
| — | `#ffc83d` | `#17204a` | `outline-focus` | Focus ring on the counter (always ink on paper) |
| — | `transparent` | `#17204a` | `border-input-edge` | A text input's border on the counter |
| `{colors.disabled-fill}` / `-day` | `#222c5e` | `#c9d0ec` | `disabled:bg-disabled` | Disabled button fill |
| `{colors.disabled-text}` / `-day` | `#7a83b8` | `#5f6896` | `disabled:text-disabled` | Disabled button label (3.6:1 / 3.5:1 on the fill) |

### Shape
| Token | Value | Tailwind | Use |
|---|---|---|---|
| `{rounded.control}` | 4px | `rounded-control` | Buttons, inputs, rows, tiles, options, fields |
| `{rounded.ticket}` | 10px | `rounded-ticket` | Outside of a whole ticket, stub or sheet |
| — | 50% | `rounded-full` | True circles only (notches) |

`disabled` has a different value for each job: `bg-disabled` reads
`--background-color-disabled` and `text-disabled` reads `--text-color-disabled`.

Perforations, notches and the cover's hatching are `@utility` classes in `src/index.css`, not
arbitrary values repeated in components:

| Class | Draws | Adjust with |
|---|---|---|
| `perforation-x` / `perforation-y` | A line of punched holes across / down a strip. Size the element as the strip (`h-3 w-full`) | `holes-counter` or `holes-ink` for what shows through (default: the counter's perforation colour); `[--hole-radius:3px]` (3–4.5px), `[--hole-pitch:22px]` (14–22px) |
| `notch-x` / `notch-y` | Half-circles masked out of the left and right / top and bottom edges | `[--notch-at:15px]` (default 50%), `[--notch-radius:22px]` (default 10px). The mask clips `box-shadow`, so put a ticket's `drop-shadow` on its parent |
| `hatch` | The cover's diagonal coral hatching | — |

### Elevation
Only paper casts a shadow, and only one. Like the counter colours, these switch between night
and day (`@theme inline`, values in DESIGN.md → Elevation & Depth).

| Token | Tailwind | Use |
|---|---|---|
| ticket | `drop-shadow-ticket` | The homepage ticket and the verdict ticket |
| stub | `drop-shadow-stub` | The stub beside the board in the wide game room |
| docked | `shadow-docked` | The phone stub docked at the bottom |
| backdrop | `backdrop:bg-backdrop` | Behind a sheet or window |

### Motion
Defined in `@theme`: `--ease-out` is replaced by the strong curve, and `--ease-drawer` is added.
Every motion here comes with its reduced-motion version.

| Token | Value | Tailwind | Use |
|---|---|---|---|
| `ease-out` | `cubic-bezier(0.23, 1, 0.32, 1)` | `ease-out` | The peek (220ms open, 160ms close) |
| `ease-drawer` | `cubic-bezier(0.32, 0.72, 0, 1)` | `ease-drawer` | A sheet rising on a phone (320ms) |
| press | scale 0.97 in 140ms `ease-out`; colours in 150ms `ease` | `press` | Anything you press. A keyboard press doesn't move it, and neither does a button marked `aria-disabled`; reduced motion keeps only the colour change |
| window opening | 200ms `ease-out`, from 0.97 and transparent | `animate-window-in motion-reduce:animate-fade-in` | Dialogs on wide screens |
| sheet rising | 320ms `ease-drawer`, from below the screen | `animate-sheet-in motion-reduce:animate-fade-in` | Sheets on phones |
| the stamp | 180ms `ease-out` from scale 1.18 and transparent, 120ms after the verdict prints; no rotation | `animate-stamp-in motion-reduce:animate-none` | The verdict's side on the result ticket, once per result. Nowhere else |
| print-in | 150ms `ease-out`, from 4px lower and transparent | `animate-print-in` | The result ticket's votes and vote totals as they print, each once. Nowhere else |
| colour change | `ease` (the default timing, `--default-transition-timing-function`), 150–200ms | `transition-colors duration-200` | Lit/unlit rows, the armed bar, the timer going coral |

All motion is CSS: framer-motion was uninstalled after Task 4.4, and a motion library would be a
new dependency.
Under `prefers-reduced-motion`, movement becomes a short fade (`motion-reduce:`) or nothing.

### Typography (Archivo, and IBM Plex Mono for data)
Each is a `--text-<token>` in `@theme` with line height, tracking and weight built in. The
family is `font-archivo`, set on the body, so every page is in Archivo (the `font-archivo` some
screens still set on their root is now redundant but harmless). Width isn't part of a text
token, so condensed roles add `font-stretch-[66%]` (or 75%).

| Token | Size | Weight | Width | Tailwind |
|---|---|---|---|---|
| `{typography.display}` | 46–96px fluid | 850 | 66% | `text-display font-stretch-[66%]` |
| `{typography.headline}` | 56px (44–84) | 850 | 66% | `text-headline font-stretch-[66%]` |
| `{typography.title}` | 36px (30–36) | 850 | 66% | `text-title font-stretch-[66%]` |
| `{typography.value}` | 26px | 800 | 75% | `text-value font-stretch-[75%]` |
| `{typography.body-lg}` | 18px | 650 (800 on buttons) | 100% | `text-body-lg` |
| `{typography.body}` | 16px | 500 | 100% | `text-body` |
| `{typography.small}` | 13px | 600 | 100% | `text-small` |
| `{typography.label}` | 12px, 0.14em, uppercase | 700 | 100% | `text-label uppercase` |
| `{typography.data}` | 13px | 500 | IBM Plex Mono | `font-mono text-data` |

Bigger data takes a display token in Plex Mono 700: the timer and the lobby's code
`font-mono text-headline font-bold` (the timer drops to 48px under 360px and grows to 84px from 760px), code boxes `font-mono text-title font-bold`, vote totals
`font-mono text-value font-bold`, points in the standings `font-mono text-body font-bold`. `text-serial` is gone, with the serial numbers.

Archivo and IBM Plex Mono load from Google Fonts in `index.html` (Archivo
`wdth,wght@62..100,400..900`, Plex Mono `wght@500;700`). They are the only faces: Inter went
in Task 4.4, and Plex Mono came in as the data face on 2026-12-15.

While Archivo loads, `--font-archivo` uses stand-ins: the `@font-face` rules at the top of
`src/index.css` turn Arial (or Roboto on Android), already on the device, into faces as wide as
Archivo at each width and weight in use, so nothing moves when it arrives (Task 4.7). They
download nothing, so they aren't another typeface. A new width or weight takes the nearest
rule's scale, which may not match: measure it and add a rule. Plex Mono's stand-in,
`IBM Plex Mono Fallback`, is Courier New (Menlo, Droid Sans Mono or Liberation Mono where
that's missing), which already has Plex Mono's advance width; it only takes Plex Mono's ascent
and descent, so lines keep their height.

---

## Hard Rules

These apply at all times. Do not violate them for any reason.

- **Never commit `.env`** — it is git-ignored, never touch it
- **Never use the Supabase `service_role` key** — the client uses the anon/publishable key only
- **Never query `is_spy` for other players** — always use the `players_public` view when listing players; only query `players` directly for the current user's own row
- **Never call `supabase` directly from a component** — all Supabase calls live in custom hooks inside `src/hooks/`
- **Never assign roles client-side** — role assignment must use a Supabase Edge Function or database RPC function; never write `is_spy` from React code
- **Never do a read-then-write for host promotion** — host promotion must use a single RPC call with a `WHERE is_host = false` guard to prevent race conditions
- **Never create new top-level folders** without being explicitly asked
- **Never refactor working code** unless explicitly instructed
- **Never use inline styles** — Tailwind utility classes only. Patterns a class can't express (perforations, notches, the cover's hatching) are defined once with `@utility` in `src/index.css`
- **Never use pill buttons or soft rounded cards** — corners come from the shape tokens: 4px (`rounded-control`) on buttons, inputs, rows, tiles and fields; 10px (`rounded-ticket`) on a whole ticket, stub or sheet. `rounded-full` is for true circles only (notches)
- **Never bounce** — no springs on UI. Motion uses the motion tokens: `ease-out` for presses, the peek and windows; `ease-drawer` for sheets. No entrance animation on pages or primary actions, nothing moves on a keyboard action (colours may still change), and every motion has a reduced-motion version
- **Never use Tailwind's default colour palette or raw hex in components** — use the ticket colour tokens in the table above (`bg-counter`, `bg-coral`, `text-vote-print` …). Counter colours switch between night and day; paper colours never do. Each colour has one job: in the game room, yellow is the vote and coral is you and your secret. After a round, magenta (`bg-magenta`) is the Spy's side, on the verdict and the win table only; nothing is magenta during a round
- **Never load a typeface beyond the two** — Archivo (Google Fonts, variable width and weight) sets every word; its width axis does display (66–75%) and body (100%). IBM Plex Mono (500 and 700) sets data only: codes, the timer, totals, points, ranks, the footer's build stamp and the homepage's step stamps (`font-mono`); the verdict's stamps are Archivo. Never set words in Plex Mono. The data face was added on 2026-12-15 for the 5.2 re-audit
- **Never show a secret uncovered** — the location and the Spy role stay covered until the player presses and holds
- **Never install a new dependency** without being explicitly asked

The design rules above apply to new and rebuilt code. A screen that hasn't been rebuilt yet keeps its current look until its Phase 3–4 task replaces it whole; don't patch old screens toward the new look.

---

## Coding Practices

Write clean, production-quality code at all times. These apply to every file you touch.

### General
- Write code that is readable first, clever second — prefer clarity over brevity
- Keep components small and focused — one responsibility per component
- Functional components only, no class components
- Named exports for components, default exports for pages
- Always handle loading and error states — never assume a Supabase call succeeds
- Clean up Supabase Realtime subscriptions on component unmount to prevent memory leaks — always return the unsubscribe function from `useEffect`
- Keep `useEffect` dependencies accurate and complete — no suppressed lint warnings
- Derive values from state where possible — avoid storing derived data in separate state variables

### Naming
- Components: `PascalCase` (e.g. `PlayerCard`, `TimerDisplay`)
- Hooks: `camelCase` prefixed with `use` (e.g. `useRoom`, `usePlayers`)
- Files: match the component or hook name exactly
- Variables and functions: `camelCase`, descriptive — no single-letter variables outside of loop counters

### Error Handling
- Every Supabase call must have error handling — log the error and surface a user-friendly message where appropriate
- Never let the UI silently fail — the player should always know if something went wrong
- Never expose raw Supabase error details to the UI — log to console, show a generic message to the player
- Validate all user inputs client-side before sending to Supabase

### Comments
- Comment the *why*, not the *what* — the code itself should explain what it does
- Add a short comment above any Supabase query that has non-obvious logic (e.g. RLS-related decisions)
- No commented-out dead code — delete it

---

## When in Doubt

- Ask before installing any new dependency
- Ask before creating any file outside the defined structure
- Ask before writing any Supabase database function or RPC
- Ask before making any decision that affects the database schema or RLS policies
- Never assume a feature is out of scope — check `docs/placeless-requirements.md` first

---

## Current Status

Update this section at the end of every session. Treat this as the source of truth for what is and isn't done. _Last updated: 2026-12-19._

> **Pick up here:** the **Where we are** section of `docs/superpowers/plans/2026-12-13-design-audit-redesign.md` is the handoff: what's done and left, the order of the next steps, how to run the checks, what's owed on real devices, and the 2026-12-15 repo review (F1–F14). The `redesign` branch is pushed. Draft PR #33 merges it into `dev` at the release (5.6); keep it a draft until then. Left: 5.4 (real devices) and 5.6 (the release).

> **Live** at https://placeless.vercel.app, on v1.2.1 (`main` @ `5aa4518`, deployed by Vercel on 2026-12-13). Vercel deploys every push to `main`.

### ✅ Done — scaffold, design, marketing + entry flow
- [x] Vite + React project initialized
- [x] `docs/` folder with requirements and hosting docs
- [x] `DESIGN.md` design system in place
- [x] Dependencies installed: `react-router-dom`, `@supabase/supabase-js`, `tailwindcss`, `framer-motion` (framer-motion was uninstalled after Task 4.4 of the redesign; motion is CSS now)
- [x] Supabase project created and healthy
- [x] 4 tables created (`rooms`, `players`, `votes`, `events`), initial RLS, realtime, and hourly cleanup cron configured via the dashboard _(now superseded/extended by the committed migrations — see below)_
- [x] `.env` populated with Supabase URL + anon key
- [x] `src/lib/supabase.js` initialized (anon key only)
- [x] Tailwind v4 configured in `vite.config.js` + `index.css`; Inter loaded (300/400); `ss01` global; `--text-display-*` / `--text-heading-md` type tokens added (all replaced in the redesign: Archivo and IBM Plex Mono, and the ticket tokens in **Design Token → Tailwind Translation**)
- [x] React Router configured in `App.jsx` (all 5 routes)
- [x] `src/data/locations.js` populated (28 locations since 2026-12-23, 33 before; `0013` is the server's half)
- [x] Homepage (`/`) built
- [x] Play Hub (`/play`) built
- [x] Join page (`/play/join`) built
- [x] How to Play (`/play/how-to-play`) built

### ✅ Done — game room + backend
- [x] Anonymous identity (`src/lib/player.js`) + room create/join moved to server RPCs in `useRoom` (fixes the capacity race + duplicate-name gaps)
- [x] `useGameRoom` hook — realtime subscribe→refetch, reconnect-on-mount, host auto-promotion, all game actions, subscription cleanup on unmount
- [x] Room page (`/room/:code`) — Lobby state (roster, code share, host timer selector, start gate)
- [x] Room page — Role Reveal state (private card, ready-up, host "begin now")
- [x] Room page — Playing state (server-anchored timer, Accuse, spy "Guess Location")
- [x] Room page — Voting state (live tally, one vote/round, can't-vote-self)
- [x] Room page — Results state (spy + location reveal, winner, Play Again / Leave)
- [x] SQL migrations committed to `supabase/migrations/` — canonical schema, RLS + column-grant secrecy (`is_spy`/`player_uuid`/`location` hidden), all `SECURITY DEFINER` RPCs, realtime publication + cleanup cron
- [x] Adversarial review pass (SQL/RLS, hard rules, React/spec); real findings fixed
- [x] Lint clean + production build green

### 🚀 Shipped
- [x] **Launched** (June 2026): play and join pages, the game room, room controls, dark mode and branding (PRs #2–#8)
- [x] **Vercel** connected to GitHub and deploying `main` to https://placeless.vercel.app, with `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` set. SPA rewrite and Node 22 pin in PR #9; Web Analytics and Speed Insights in PR #11
- [x] **Room capacity raised to 15** (PR #12, 2026-09-17). Verified live: the 16th player is turned away
- [x] **Released 2026-12-13:** stale-vote fix (#13); realtime re-sync, host handover and the spy-assignment fix (#17); v1.1.0 version and commit in the footer (#19); v1.1.1 navbar on phones and How to Play rules (#23); v1.2.0 away players, the Spy leaving, the next-round minimum and clearer room codes (#26); v1.2.1 friendlier errors, bold text, lobby and button fixes (#29)

### 🗄️ Database — production Supabase, plus a dev project
- [x] **Dev project `placeless-dev` set up** (2026-12-13): built from `0001`–`0008` in a fresh Supabase project, and checked with a verification query; `0009` ran there the same day and `0010` on 2026-12-19. Used for local testing through the maintainer's local `.env`. Vercel (Production and Preview) still points at production
- [x] **Twelve migrations became five** (2026-12-24): `0001`–`0004` are what production runs, and `0013_redesign_release.sql` holds the old `0009`, `0011` and `0012` for the release. The lines below use the old numbers; `supabase/README.md` → The old numbers says where each one went
- [x] **`0001`–`0004` live**: the live game runs on the schema and RPCs they create
- [x] **Applied `0005_clear_votes_on_new_game.sql` to the live project** (2026-09-16) — fixes the vote-lock bug (a previous game's votes were read as the new game's, disabling every player's vote button so the host had to skip). Also cleans up rows already on file, which unblocks any room stuck on the voting screen
- [x] **Applied `0006_atomic_role_assignment.sql` to the live project** (2026-12-12) — `start_game` / `next_round` assign the spy in the same `UPDATE` that resets every player, so no realtime event singles out the spy's row
- [x] **Applied `0007_presence_host_failover.sql` to the live project** (2026-12-12, before the client shipped) — heartbeats + automatic host handover after 90s of host silence (a host who closed the tab without pressing Leave used to freeze the room)
- [x] **Applied `0008_away_players.sql` to the live project** (2026-12-13, before the client shipped): players with no heartbeat for 90s count as away and are left out of the vote counts; the spy leaving mid-round ends it; `next_round` rechecks the 3-player minimum; room codes drop O/0/I/1
- [x] **Applied `0010_name_rules.sql` to the live project** (2026-12-19, after `placeless-dev` the same day): names are cleaned (invisible characters and direction controls dropped, spaces collapsed) and need 2 to 20 characters, a letter or number, and not "You". It works with both clients, so it went ahead of the release
- [ ] **`0013_redesign_release.sql` on `placeless-dev`, once**: it already has the old `0009` to `0011`, and this brings it level whether or not the old `0012` was run there
- [ ] **`0013_redesign_release.sql` on production**, at the release (Task 5.6), the moment the new client is live. The redesign's client needs it (secret votes), and the v1.2.1 client stops updating live once it runs, so the two go out together. It also fixes the host seat left empty when a group leaves together, a stale New game press clearing a live round, a guess during the vote and quiet lobbies deleted with players in them, and has the 28 locations. Tested on a local Postgres on 2026-12-24. The check to run after it is in `supabase/README.md`
- New migrations: the maintainer runs them in the Supabase SQL editor. A migration that a new client depends on must be live before that client ships

### 🎨 Redesign prep
- [x] **Third-party design skills added** (PR #30, 2026-12-13): Impeccable and 20 of Emil Kowalski's skills are copied into `.claude/skills/` and `.claude/agents/`, and taste-skill is a Claude Code plugin declared in `.claude/settings.json`. They are Claude Code tools and advise only: `DESIGN.md` and the Hard Rules still decide. Sources, licenses and setup are in `.claude/skills/SOURCES.md`; which skill to use for what is in `CLAUDE.md` → Design Skills
- [x] **New look chosen and the design rules replaced** (2026-12-13, branch `redesign`): the Ticket stubs look (night-blue counter, coral and yellow ticket stock, Archivo, 4px corners, perforations, press-and-hold secrets) replaces the purple one. `DESIGN.md`, the design Hard Rules and the token table were rewritten for it, with a night and a day theme that follow the device setting until the player picks one (decisions D1, D2 and D8 in `docs/superpowers/plans/2026-12-13-design-audit-redesign.md`)
- [x] **Put the ticket tokens and Archivo into code** (Tasks 2.3–2.5, 2026-12-13): colours for night and day, the type scale, shapes, motion and the paper utilities are in `src/index.css`; the old screens look the same
- [x] **Rebuild the screens** in the ticket look (Phases 3–4, through Task 4.4, 2026-12-13): the game room, the site header and footer, the homepage, Play, Join, the invite ticket, the 404, the rules page and the Leave dialog. Inter, the old purple tokens and framer-motion (uninstalled) are gone
- [x] **Copy pass in the rules page's voice** (Task 4.5, 2026-12-13): the page title and a description for link previews, the server's errors on the entry tickets, the closed-room screen, and one word per thing (`PRODUCT.md` → Voice)
- [x] **No jump when the font loads** (Task 4.7, 2026-12-13): stand-in faces made from Arial or Roboto on the device, scaled to Archivo's widths, hold its place while it loads. On Slow 4G the worst page's CLS went from 0.137 to 0; none is above 0.0003. No new dependency
- [x] **The room and the client load separately** (Task 4.8, 2026-12-13): the JavaScript a site page needs before it shows went from 145 to 87 kB gzipped. On Slow 4G the site pages show about 0.4 s sooner (2.2 s → 1.8 s), and a room link opens a little sooner (2.92 → 2.80 s). No new dependency
- [x] **The ticket favicon** (Task 2.7, 2026-12-14): `public/logo.svg` is the homepage ticket in small, readable at 16px on light and dark tabs, with a 180px home-screen icon (`apple-touch-icon.png`) and a `favicon.ico`. The wordmark stays live text in Archivo. The unused Vite icon files are gone
- [x] **Accessibility and quality pass** (Task 5.1, 2026-12-14): every page and room state, in night and day, at 375 and 1280px, meets WCAG AA. The fixes: the cover's words now sit on plain coral (the small hint was 4.0:1 over the hatching), the homepage forms go on one row from 600px, four small links got taller tap areas, and the status bar takes the counter colour. A whole game can be played with the keyboard alone, and reduced motion swaps every movement for a fade or nothing
- [x] **Game-night fixes from the audit** (Phase 1, PR #32 into `dev`, 2026-12-13): hidden vote counts, the marked suspect, host management only in the lobby, a real disabled state, confirm before leaving, tied ranks, the 404, field errors and the remembered name. Never released on its own; it ships with the redesign
- [x] **Fix what the re-audit found** (Task 5.2, 2026-12-15, `56ddf74` on `redesign`): the re-audit ("Placeless redesign audit" Claude Doc, 2026-12-14) scored the design 6 (from 4) and the product 8 (from 7). The fixes: one neutral "Locked in" after any guess, for every role, and guess copy true for every role ("Lock in Beach?", "If you're the Spy, this ends the round"); the verdict coloured by side (magenta for the Spy, after a round only) and the win table stamped to match; the last round leads with the game's winner; "Counting the votes…" fills the reveal; IBM Plex Mono for data (codes, the timer, totals, points); Join a room in the phone header and one name field on the homepage; live room details on the invite; Stay the default in the Leave dialog; no points during play; body text at 16px; no tilt and no serials; bigger lobby tiles with the code printed once; a ticket touch on the rules page and the closed room; share-card tags and image (`public/og.png`)
- [x] **Finish Task 5.2** (2026-12-19, `a520002` on `redesign`): the motion reviewer, `/review-animations` and `/break-ui` ran (F12). Their fixes: the vote totals print once each and Next round and the standings no longer print in; colour changes use `ease`; hover only under a fine pointer; no press on a disabled button; long names take a second line instead of being cut short (the vote question, the board from 760px, the verdict's totals and standings), and the verdict ticket's grids hold to its width; "You" decided by id and right-to-left names isolated; a smaller timer under 360px; the stub undocks under 500px tall; the verdict's facts take one line each under 400px; name rules in the forms and in `0010`. Step 2's bare board is kept (F13). The 33 location stamps are Later, with D5
- [ ] **Test on real devices** (Task 5.4): the full list is in the plan's Where we are (the room, the font stand-ins on an iPhone and an Android phone, the home-screen icon, 15 players, a screen reader and more)
- [x] **Regenerate DESIGN.md and update the status docs** (Tasks 5.3 and 5.5, 2026-12-19): DESIGN.md refreshed from the shipped code (its North Star, rules and Do's and Don'ts kept), with the token tables here and in CLAUDE.md brought in line; the requirements doc rewritten to the rules the code enforces; README, known issues (BUG-19 to BUG-22), the hosting doc and the Supabase README's win table corrected
- [x] **Visual polish pass** (2026-12-23, on `redesign`): no new look, colours, fonts or dependencies. The result starts at the left edge with a bigger side stamp, and from 1024px the standings sit beside the ticket; the homepage's locations are one block of display type; the forms on the homepage ticket line up; the room's name is a real heading; the header, footer and room rows share the page's edges; the 404 uses the width on laptops. DESIGN.md records it
- [ ] **Release** (Task 5.6). The release needs `0013` on production at the same moment as the new client, and a version decision (D10: `npm version minor` would make 1.3.0, the docs say v1.4.0)

### ⏳ Still open
- [ ] **Finish the secrecy check.** The realtime half passed in a live game on 2026-12-13: during New Game → Start, no WebSocket message contained `is_spy`, `player_uuid` or `location`. Still to run: the `anon` `select` check in `supabase/README.md`
- [ ] **Playtest the untested paths:** two games in a row in one room (BUG-01's vote clear-out), a player who backgrounds the app mid-round, and a refresh mid-game. Live games on 2026-12-13 already confirmed the round start and the host handover
- [x] **BUG-20 to BUG-28 settled** (2026-12-23, `docs/known-issues.md`): Next round waits, disabled, while fewer than 3 players are here; the lobby's step buttons are drawn; the Leave dialog says you can't rejoin until a new game; name fields count characters; the unused CSS is gone. The SQL half is in `0013`, above. Make host outside the lobby stays as it is on the server

### 🧊 Backlog / optional
- [ ] `uipro-cli` is tooling but sits in `dependencies`, so Vercel installs it on every build. Moving or removing it is a dependency change, so ask first
- [ ] Committed `.pyc` files under `.gemini/skills/ui-ux-pro-max/scripts/__pycache__/`; add `__pycache__/` to `.gitignore`
