# CLAUDE.md — Placeless

Placeless is a free, browser-based multiplayer social deduction game inspired by Spyfall.
One player is secretly the **Spy**; everyone else shares a secret **location**. The Spy
tries to deduce the location from conversation; everyone else tries to expose the Spy.

This file is my operating contract for the repo. It mirrors the **Hard Rules**, **Tech
Stack**, and **Coding Practices** from `GEMINI.md` (the agent briefing originally written
for Gemini CLI) and adds a **Build & Test Commands** section for myself.

---

## Canonical Docs & Precedence

Read these in full before doing any work. **Do not write feature code until the next task
is discussed and agreed.**

- `docs/placeless-requirements.md` — game rules, user flows, DB schema, RLS, cleanup, page/component specs
- `DESIGN.md` — colors, typography, spacing, components, responsive rules
- `docs/placeless-hosting.md` — stack overview, env vars, deployment workflow
- `GEMINI.md` — agent briefing (source of the rules mirrored here)

**Precedence when docs conflict:**
1. `docs/placeless-requirements.md` wins over `GEMINI.md` / this file for **game logic & scope**.
2. `DESIGN.md` wins for **all visual decisions**.
3. `DESIGN.md` describes the **Ticket stubs** look, adopted on 2026-12-13 (decisions D1 and
   D2 in `docs/superpowers/plans/2026-12-13-design-audit-redesign.md`). It replaced the
   purple "alpha-playful" system (Inter, pill buttons, bouncy springs). It began as a seed
   written from the two approved prototypes and was regenerated from the shipped code on
   2026-12-19 (Task 5.3), so it records the system as built.

---

## Tech Stack

Mirrored from `GEMINI.md`, annotated with the versions actually installed (`package.json`).

| Layer | Per `GEMINI.md` | Actually installed | Notes |
|---|---|---|---|
| Framework | React 19 + Vite 8 | **React 19.2.5**, Vite 8 | `GEMINI.md` was brought up to React 19 on 2026-12-19 (it used to say 18). |
| Routing | React Router 7, declarative only (`<Routes>`/`<Route>`, **no loaders/actions**) | **react-router-dom 7.15.0** | Keep the behavioral rule: declarative `<Routes>`/`<Route>` only, no data-router loaders/actions. |
| Styling | Tailwind CSS v4 (Vite plugin) | `@tailwindcss/vite` + `tailwindcss` 4.x | Tailwind **v4** — config lives in `vite.config.js` / `index.css`, no `tailwind.config.js`. |
| Animation | CSS only, no animation library | CSS only (framer-motion uninstalled after Task 4.4) | CSS transitions and keyframes with the motion tokens. A gesture that tracks a finger would need a motion library again: ask first, it's a new dependency. No springs on UI. |
| Backend | Supabase (`@supabase/supabase-js` v2) | 2.105.4 | Database, Realtime, RLS. Anon/publishable key only. |
| Hosting | Vercel (deploy from GitHub `main`) | — | Auto-deploys on push to `main`. |
| Auth | None — anonymous UUID via `localStorage` (`placeless_player_id`) | — | UUID is internal, never shown to the user. |

> `uipro-cli` is also a dependency but is tooling, not part of the runtime stack.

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

Routes (per requirements §4): `/` (Home) · `/play` (Play Hub) · `/play/join` (Join) ·
`/play/how-to-play` (Rules) · `/room/:code` (Game Room — lobby → playing → voting → ended).

---

## Build & Test Commands

Run from the repo root. Package manager: npm. Node: v22.

| Command | What it does |
|---|---|
| `npm install` | Install dependencies. |
| `npm run dev` | Start the Vite dev server (local development). |
| `npm run build` | Production build via `vite build`. |
| `npm run preview` | Serve the production build locally to smoke-test it. |
| `npm run lint` | ESLint over the project (`eslint .`). Must be clean — no suppressed warnings. |

There is **no automated test runner configured** (no `npm test`, no Vitest/Jest). Verify
changes via `npm run dev` + manual checks and `npm run build` for type/build errors. If a
test setup is wanted, ask before adding one (it would be a new dependency).

Env vars (local `.env`, git-ignored; also set on Vercel): `VITE_SUPABASE_URL`,
`VITE_SUPABASE_ANON_KEY`. Commit a `.env.example` with blank values only.

### What loads when

The game room and the Supabase client are built into files of their own (Task 4.8), so the
site pages show without them:

- `src/lib/deferred.js` loads them. `main.jsx` starts both downloads once a page has loaded.
  `useRoom` awaits them on Create and Join.
- On a room's own address, `vite.config.js` makes `index.html` request them alongside the
  main file, and `main.jsx` renders once they've arrived.
- Don't import `lib/supabase.js` or `pages/GameRoom.jsx` statically from anything a site
  page uses: that puts the client back in the main file. Go through `deferred.js`.
  `useGameRoom` imports the client directly, which is fine because only the room uses it.
- `npm run build` lists the files. The main `index-*.js` is about 290 kB (90 kB gzipped),
  with `GameRoom-*.js` and `supabase-*.js` beside it. If Supabase shows up in the main file,
  a static import has crept in.

### Releases & version numbers

The footer shows `v<version> · <commit>`. The version comes from `package.json`. The commit is
Vercel's `VERCEL_GIT_COMMIT_SHA`, baked in at build time by `vite.config.js`, so it changes on
every deploy even if the version doesn't.

Every `dev` → `main` release bumps the version first, on `dev`:
`npm version <patch|minor> --no-git-tag-version`. Use `patch` for bug-fix-only releases and
`minor` when players get new behaviour. This updates `package.json` and `package-lock.json`.

---

## Hard Rules

These apply at all times. Do not violate them for any reason.

- **Never commit `.env`** — it is git-ignored, never touch it.
- **Never use the Supabase `service_role` key** — the client uses the anon/publishable key only.
- **Never query `is_spy` for other players** — always use the `players_public` view when listing players; only query `players` directly for the current user's own row.
- **Never call `supabase` directly from a component** — all Supabase calls live in custom hooks inside `src/hooks/`.
- **Never assign roles client-side** — role assignment must use a Supabase Edge Function or database RPC function; never write `is_spy` from React code.
- **Never do a read-then-write for host promotion** — host promotion must use a single RPC call with a `WHERE is_host = false` guard to prevent race conditions.
- **Never create new top-level folders** without being explicitly asked.
- **Never refactor working code** unless explicitly instructed.
- **Never use inline styles** — Tailwind utility classes only. Patterns a class can't express (perforations, notches, the cover's hatching) are defined once with `@utility` in `src/index.css`.
- **Never use pill buttons or soft rounded cards** — corners come from the shape tokens: 4px (`rounded-control`) on buttons, inputs, rows, tiles and fields; 10px (`rounded-ticket`) on a whole ticket, stub or sheet. `rounded-full` is for true circles only (notches).
- **Never bounce** — no springs on UI. Motion uses the motion tokens: `ease-out` for presses, the peek and windows; `ease-drawer` for sheets. No entrance animation on pages or primary actions, nothing moves on a keyboard action (colours may still change), and every motion has a reduced-motion version.
- **Never use Tailwind's default colour palette or raw hex in components** — use the ticket colour tokens in the table below (`bg-counter`, `bg-coral`, `text-vote-print` …). Counter colours switch between night and day; paper colours never do. Each colour has one job: in the game room, yellow is the vote and coral is you and your secret. After a round, magenta (`bg-magenta`) is the Spy's side, on the verdict and the win table only; nothing is magenta during a round.
- **Never load a typeface beyond the two** — Archivo (Google Fonts, variable width and weight) sets every word; its width axis does display (66–75%) and body (100%). IBM Plex Mono (500 and 700) sets data only: codes, the timer, totals, points, ranks, the footer's build stamp and the homepage's step stamps (`font-mono`); the verdict's stamps are Archivo. Never set words in Plex Mono. The data face was added on 2026-12-15 for the 5.2 re-audit.
- **Never show a secret uncovered** — the location and the Spy role stay covered until the player presses and holds.
- **Never install a new dependency** without being explicitly asked.

The design rules above apply to new and rebuilt code. A screen that hasn't been rebuilt yet
keeps its current look until its Phase 3–4 task replaces it whole; don't patch old screens
toward the new look.

---

## Coding Practices

Write clean, production-quality code at all times. These apply to every file I touch.

### General
- Write code that is readable first, clever second — prefer clarity over brevity.
- Keep components small and focused — one responsibility per component.
- Functional components only, no class components.
- Named exports for components, default exports for pages.
- Always handle loading and error states — never assume a Supabase call succeeds.
- Clean up Supabase Realtime subscriptions on component unmount to prevent memory leaks — always return the unsubscribe function from `useEffect`.
- Keep `useEffect` dependencies accurate and complete — no suppressed lint warnings.
- Derive values from state where possible — avoid storing derived data in separate state variables.

### Naming
- Components: `PascalCase` (e.g. `PlayerCard`, `TimerDisplay`).
- Hooks: `camelCase` prefixed with `use` (e.g. `useRoom`, `usePlayers`).
- Files: match the component or hook name exactly.
- Variables and functions: `camelCase`, descriptive — no single-letter variables outside of loop counters.

### Error Handling
- Every Supabase call must have error handling — log the error and surface a user-friendly message where appropriate.
- Never let the UI silently fail — the player should always know if something went wrong.
- Never expose raw Supabase error details to the UI — log to console, show a generic message to the player.
- Validate all user inputs client-side before sending to Supabase.

### Comments
- Comment the *why*, not the *what* — the code itself should explain what it does.
- Add a short comment above any Supabase query that has non-obvious logic (e.g. RLS-related decisions).
- No commented-out dead code — delete it.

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
`font-mono text-value font-bold`, points in the standings `font-mono text-body font-bold`.
`text-serial` is gone, with the serial numbers.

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

## Design Skills (`.claude/skills/`)

Third-party design skills are vendored for the redesign. Taste-skill is the exception: it's
too large to copy in, so it's a plugin declared in `.claude/settings.json`. Sources,
versions and how to update them are in `.claude/skills/SOURCES.md`. Don't edit them in place.

**They advise; this file and `DESIGN.md` decide.** The Ticket stubs look was adopted on
2026-12-13, so a palette, font, radius or easing a skill proposes that conflicts with
`DESIGN.md` is only a proposal. Taste-skill's house style (stock photography, a load
entrance on every hero, shader scenes) doesn't apply here. `/pick-ui-library` suggestions
still need the user's OK (no new dependencies).
`/fix-layout-shift` tells the agent to run `npm i -D playwright-core`; that adds a dependency,
so ask first. `/learn-taste` and `/impeccable document` write to `DESIGN.md`, so confirm
before running them.

**Third-party assets keep their credits.** Photos, icons, logos and fonts a skill brings into
the app (taste-skill's photo and icon libraries, for example) are licensed separately from
the skills, and they ship with the game.
- Before shipping one, check its license allows the use, and keep the attribution it requires
  where players can see it. Taste-skill puts photo credits in one footer line: keep that line
  whenever the footer changes.
- Brand logos are trademarks too. Only use them to name the brand, never to imply endorsement.
- Write code from a skill's guidance; don't copy whole files from `.claude/` into `src/`. If a
  file has to be reused as-is, keep its copyright and license notice at the top.

| Job | Reach for |
|---|---|
| Capture product context before redesigning | `/impeccable init` (writes `PRODUCT.md`, leaves `DESIGN.md` alone) |
| Critique or audit the current UI | `/impeccable critique` · `/impeccable audit` |
| New visual direction for a screen or flow | `/impeccable` (`shape` first) |
| Marketing home page (`/`) | `/taste-skill:design-taste-frontend` (plugin; built for landing/company sites, not the game room) |
| Build an animation · coordinate several | `/animate` · `/choreograph` |
| Review or clean up motion | `/review-animations` · `/improve-animations` · `/remove-animations` · `/interrupt-ui` |
| Make it feel native on phones | `/mobile-native` · `/gestures` |
| Stress-test layouts | `/break-ui` · `/fix-layout-shift` |
| Not sure which skill | `/ask-emil` |

---

## When in Doubt

- Ask before installing any new dependency.
- Ask before creating any file outside the defined structure.
- Ask before writing any Supabase database function or RPC.
- Ask before making any decision that affects the database schema or RLS policies.
- Never assume a feature is out of scope — check `docs/placeless-requirements.md` first.

---

## Status & Tasks

`GEMINI.md` → **Current Status** is the canonical, session-updated checklist; keep the two
in sync. Snapshot as of 2026-12-23.

**Pick up here.** The plan's **Where we are** section
(`docs/superpowers/plans/2026-12-13-design-audit-redesign.md`) is the handoff. It says what's
done and what's left, the order of the next steps, how to run the site, the room harness and
the checks, what's owed on real devices, and what the 2026-12-15 repo review found (F1–F14).
In short:
- Phases 1–4 and Task 5.1 are done. 5.2's re-audit came in on 2026-12-14 (design 4 → 6), and
  its fixes were built and committed on 2026-12-15 (`56ddf74`). Its reviews (motion,
  animations, break-ui) and their fixes were done on 2026-12-19 (`a520002`), with name rules
  in the forms and in migration `0010`, now on both databases. 5.3 (DESIGN.md regenerated)
  and 5.5 (status docs) were done the same day. BUG-20 to BUG-28 were settled on 2026-12-23,
  and a visual polish pass inside the ticket look was approved and committed the same day (the
  plan's "The visual polish pass").
  Next: 5.4 real devices, then the release (5.6). The location
  stamps are Later.
- The list went from 33 locations to 28 on 2026-12-23 (`src/data/locations.js` and `0012`; the
  two must match). `0012` still has to run on `placeless-dev`.
- `redesign` is pushed. Draft PR #33 merges it into `dev` at the release (5.6); keep it a
  draft until then.
- Phase 1 is merged into `dev` but was never released; it ships with the redesign.
- The release number is D10: `npm version minor` would make 1.3.0, and the docs say v1.4.0.
- The check scripts and room harness live outside the repo, in a Downloads folder whose path
  is in Claude's memory.

**Live:** https://placeless.vercel.app, on v1.2.1 (`main` @ `5aa4518`, deployed 2026-12-13).
Vercel deploys every push to `main`; see **Releases & version numbers** above. The marketing
site, entry flow, How to Play and the full game room are all live.

**Database:** migrations `0001`–`0008` and `0010` are on the production Supabase project. `0005`–`0008`
were applied on 2026-09-16, 2026-12-12 (`0006`, `0007`) and 2026-12-13, and `0010` on
2026-12-19; the live game runs on
the schema and RPCs that `0001`–`0004` create. A second project, `placeless-dev`, was built
from `0001`–`0008` on 2026-12-13 for local testing, and `0009` (secret votes) ran there the
same day; the maintainer's local `.env` points at it. The `redesign` client needs `0009`, and
the v1.2.1 client stops updating live once `0009` runs, so the two must reach production
together (the plan's Task 5.6 gives the order). `0010` (name rules, 2026-12-19) ran on
`placeless-dev` and then production the same day; it works with both clients, so it didn't
have to wait for the release.
`0011` (the server half of BUG-20 to BUG-28) ran on `placeless-dev` on 2026-12-23. It needs
`0009`, so production gets it straight after `0009` at the release. No client depends on it.
`0012` (28 locations, matching `redesign`'s list) was tested on a local Postgres on 2026-12-23.
It still has to run on `placeless-dev`; production gets it after `0011` at the release, not
before, because the v1.2.1 client doesn't list Movie Theater or Gas Station.
Vercel (Production and Preview) still points at production. I can't apply migrations (no
Supabase access; `service_role` is forbidden): the maintainer runs them in the SQL editor,
with verification queries I provide. A migration that a new client depends on must be live
before that client ships.

**Redesign prep (2026-12-13):** third-party design skills were added in PR #30 (Impeccable
and Emil Kowalski's skills in `.claude/`, taste-skill as a plugin). See **Design Skills** above.

**Redesign (branch `redesign`, 2026-12-13):** the Ticket stubs look replaces the purple one
(decisions D1 and D2). `DESIGN.md`, the design Hard Rules and the token table were rewritten
for it, with a night and a day theme that follow the device setting until the player picks
one (D8). Tasks 2.3–2.5 put its tokens, utilities and Archivo into code (2026-12-13), with no
change to the old screens. Phase 3 rebuilt the whole game room (Tasks 3.1–3.8, 2026-12-13):
the room bar, lobby, stub reveal, round, vote and verdict ticket, and on laptops the round
lays the Locations list open beside the players. Its own checks on real phones are still
owed. Phase 4
(the marketing site and entry flow) has the site header and footer (4.1, 4.6), the
homepage (4.2), Play, Join, the invite ticket and the 404 page (4.3), the rules page (4.4),
and a copy pass in the rules page's voice (4.5). Every screen is now in the ticket look: 4.4
also rebuilt the Leave dialog and removed Inter, the old purple tokens and framer-motion
(since uninstalled). 4.7 stopped pages jumping when Archivo loads, with measured stand-in
faces and no new dependency (`playwright-core`, allowed by D6, wasn't needed). 4.8 put the
game room and the Supabase client in files of their own (see **What loads when**): on Slow 4G
the site pages show about 0.4 s sooner, and a room link opens a little sooner too. 2.7
(2026-12-14) replaced the purple favicon with the homepage ticket in small (`public/logo.svg`),
with a 180px home-screen icon and a `favicon.ico`; the wordmark stays live text. Phase 5 has
begun: 5.1 (2026-12-14) found one AA failure, the cover's small hint over the hatching, now
on plain coral. It also put the homepage forms on one row from 600px, gave four small links
taller tap areas, and set the phone's status-bar colour per theme. Every page and room state
now passes in both themes, and a whole game can be played with the keyboard alone. 5.2's
re-audit (2026-12-14, the "Placeless redesign audit" Claude Doc) scored the design 6 and the
product 8; its fixes (2026-12-15) give the guess one neutral "Locked in" for every role, colour
the verdict by side (magenta for the Spy, after a round only), lead the last round with the
game's winner, add IBM Plex Mono for data, keep Join a room in the phone header with one name
field on the homepage, put live room details on the invite, and drop the tilt and the serials.
Plan: `docs/superpowers/plans/2026-12-13-design-audit-redesign.md`.

**Still open:**

1. **Finish the secrecy check.** The realtime half passed in a live game on 2026-12-13:
   during New Game → Start, no WebSocket message contained `is_spy`, `player_uuid` or
   `location`. Still to run: the `anon` `select` check in `supabase/README.md`. This is the
   anti-cheat linchpin.
2. **Playtest the untested paths:** two games in a row in one room (`0005`'s vote clear-out),
   a player who backgrounds the app mid-round, and a refresh mid-game. Live games on
   2026-12-13 already confirmed the round start and the host handover.
3. **Finish the redesign (Phase 5):** 5.4 real devices (which includes item 2), then 5.6
   the release with `0009` (which includes item 1). The order and the steps are in the
   plan's Where we are.
   Phase 1, the game-night fixes, was merged into `dev` (PR #32) but never released; it
   ships with this release.
4. **Run `0011` on production** (`supabase/migrations/0011_host_handover_and_stale_actions.sql`, written and
   tested on a local Postgres on 2026-12-23). It's the SQL half of BUG-20 to BUG-28
   (`docs/known-issues.md`); the client half is on `redesign`. It ran on `placeless-dev`
   the same day; production gets it straight after `0009` at the release. The check to run after it is in
   `supabase/README.md`.
5. **Run `0012`** (`supabase/migrations/0012_locations.sql`) on `placeless-dev` now, and on
   production after `0011` at the release. The check to run after it is in `supabase/README.md`.

**Backlog (optional):**

- `uipro-cli` is tooling but sits in `dependencies`, so Vercel installs it on every build.
  Moving or removing it is a dependency change, so ask first.
- Committed `.pyc` files under `.gemini/skills/ui-ux-pro-max/scripts/__pycache__/`; add
  `__pycache__/` to `.gitignore`.
