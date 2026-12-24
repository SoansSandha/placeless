# Design Audit Redesign Plan

**Status (2026-12-23):** Phases 1–4 and Task 5.1 are done. 5.2's re-audit fixes are
committed (`56ddf74`), and its reviews (motion, animations, `/break-ui`) and their fixes were
done on 2026-12-19 (`a520002`). 5.3 (DESIGN.md) and 5.5 (status docs) were done the same
day; 5.4 (real devices) and 5.6 (the release) are left. In a new session, start with **Where
we are**, just below: it says what's done, what's left, in what order, and how to run the
checks. Phase 1 is merged into `dev` but was never released on its own, so it ships with the
redesign (D9). Migration `0009` must reach production together with the redesign's client
(5.6); `0010` (name rules) ran on both databases on 2026-12-19. BUG-20 to BUG-28 were settled
on 2026-12-23: the client half is on `redesign`, and the SQL half is `0011`, on
`placeless-dev` since the same day and on production at the release. The locations went from
33 to 28 the same day, with `0012`.

**Source:** the "Placeless design audit" Claude Doc
(https://claude.ai/artifact/1ddKCBnWnLs2ozY9L83wSQ). Read it with the Claude Docs
connector; the artifacts tool can't open it. The 5.2 re-audit is the "Placeless redesign
audit" Claude Doc (https://claude.ai/artifact/F3t9i2PPj9D9EaDPm4TYBY), read the same way.

**Goal:** Fix what the audit found, in the order it asks for. First the game-night bugs,
then one organising idea (the audit proposed "Departures"; the user chose Ticket stubs in
Task 2.2), then rebuild every surface around it. The audit
scores the product 7/10 and the design 4/10. The design scores are low for three reasons:
- the look is borrowed from Stripe;
- the three key moments (reveal, vote, verdict) are plain text cards;
- effects were added without anyone checking them, such as a gradient that never renders.

**Shape of the work:**
- **Phase 1:** fixes that survive any redesign. Planned for today's look as v1.3.0; built and
  merged into `dev`, they now ship with the redesign instead (D9).
- **Phase 2:** the direction and the design system (PRODUCT.md, DESIGN.md, tokens, fonts).
- **Phases 3–4:** the game screens, then the marketing and rules pages. One `redesign`
  branch; they ship together.
- **Phase 5:** polish, re-score against the audit, document, release.

---

## Where we are (handoff, 2026-12-23)

Read this first in a new session. The phase tables further down hold each task's details.

- **Code.** Every screen is in the Ticket stubs look. The work is on the `redesign` branch;
  the last code change is the visual polish pass (2026-12-23, see "The visual polish pass"
  below), after the fixes for BUG-20 to BUG-28 (`404bd21`, `docs/known-issues.md`), the 5.2
  reviews' fixes (`a520002`) and 5.3's and 5.5's docs. It's 0 behind
  `origin/dev`, so it merges into `dev` as a fast-forward. Lint and build are clean.
- **Pushed, with a draft PR.** `redesign` was pushed on 2026-12-15, and draft PR #33
  (`redesign` → `dev`) is open. Keep it a draft until the release (5.6): merging deploys
  nothing to players, but after it `dev` can't ship a quick v1.2.x fix.
- **Production.** https://placeless.vercel.app runs v1.2.1 (`main` @ `5aa4518`). `origin/dev`
  adds Phase 1 (`2b30149`, PR #32) on top of it, unreleased. The local `main` is 30 commits
  behind `origin/main`: pull before releasing.
- **Databases.** Production has `0001`–`0008` and `0010`. `placeless-dev` has `0001`–`0011`,
  and the local `.env` points at it. `0010` (name rules) ran on `placeless-dev` and then
  production on 2026-12-19; it works with both clients. `0009` waits for the release (F4).
  `0011` (host handover, stale New game presses, guesses during the vote, quiet rooms) ran on
  `placeless-dev` on 2026-12-23 and goes on production straight after `0009`.
  `0012` (28 locations instead of 33, matching the client's new list) was written and tested on
  a local Postgres on 2026-12-23. It still has to run on `placeless-dev`, and goes on
  production after `0011`.
  Vercel (Production and Preview) points at production, so a preview's room fails until
  Preview points at `placeless-dev` (F5).

### Each phase

| Phase | Done | Left |
|---|---|---|
| 1 Game-night fixes | 1.1–1.13 and 1.15, merged into `dev` (PR #32, 2026-12-13) | Never released alone; it ships with the redesign (D9). 1.14 dropped. Its checks in a real game are in the 5.4 list. |
| 2 Direction and design system | 2.1–2.7 | Nothing |
| 3 Game room | 3.1–3.8 | The checks on real phones (5.4). The Verify step's motion review and second `/break-ui` ran in 5.2 (F12, 2026-12-19). |
| 4 Site pages | 4.1–4.8 | The checks on real phones (5.4) |
| 5 Polish and release | 5.1; 5.2: the re-audit's fixes (`56ddf74`), then its reviews and their fixes (`a520002`); `0010` on both databases; 5.3 and 5.5 (2026-12-19); a visual polish pass (2026-12-23) | 5.4 and 5.6. Optional: a re-score against the 5.2 targets |

### Next steps, in order

1. **Push `redesign`.** Done 2026-12-15, with draft PR #33 into `dev` (F1). Vercel builds a
   preview of it whose room fails (F5).
2. **Finish 5.2.** Done 2026-12-19: the reviews ran and their fixes are built (see "The 5.2
   reviews" below). F13 is closed.
3. **Run `0010`.** Done 2026-12-19, on `placeless-dev` and then production.
4. **5.3 Regenerate DESIGN.md.** Done 2026-12-19 (see the 5.3 row).
5. **5.5 Status docs.** Done 2026-12-19 (see the 5.5 row).
6. **Run `0011` on `placeless-dev`.** Done 2026-12-23, so the real-device game (5.4) tests it.
   Production gets it at the release. **Run `0012` there too, before that game:** until then
   the server can pick one of the seven old names, which aren't on the client's list, so the
   Spy can't guess them.
7. **5.4 Real devices**, by the maintainer. Run `npm run dev -- --host` and open the LAN
   address it prints on each phone. The checklist is below. To try it on a Vercel preview
   instead, point Preview's Supabase variables at `placeless-dev` first (F5).
8. **5.6 Release.** Answer D10 first. The steps are in the 5.6 row.

### Running things locally

| What | How |
|---|---|
| The site, with real rooms on `placeless-dev` | `npm run dev`, then http://localhost:5173. A round needs 3 players: use 3 browser profiles or private windows, since each keeps its own `placeless_player_id`. |
| The production build | `npm run build`, then `npx vite preview --port 4173 --strictPort`. Locally, Vercel's analytics script fails to load; that console error is expected. |
| Room states without a database | The room harness on port 5191 (below): `?phase=lobby`, `playing`, `voting` or `ended`, plus `&theme=day` and the other options listed at the top of its `main.jsx` |
| Phones on the same Wi-Fi | `npm run dev -- --host`, then the LAN address it prints |

The check scripts and the room harness aren't in the repo. The maintainer's machine has them
in a `Placeless test scripts` folder under Downloads (Claude's memory has the full path), with
a README that gives each suite's server and the count that last passed. On 2026-12-19, after
the 5.2 reviews' fixes, they were: homepage 42, site 58, entry 97, rules 53, split 27, stub
31, round 57, vote 46, lobby 49, result 41, wide 52 (run alone; it crashes when run beside
another suite), Leave 23, the accessibility scan over 88 states with no failures, keyboard
play 63, `theme-color` 7, tap areas 4. The suites were updated for the intended changes (one
name field, "Lock it in", the yellow voted stub, "Check the code" and the rest; on
2026-12-19, names that take a second line instead of being cut short: two vote checks and
one wide check). Whether they move into the repo is D11.

### Owed on real devices (5.4)

Collected from every phase:
- A full game with 3 or more players on phones: several rounds, a vote, and the Spy
  guessing (Phases 1 and 3, the audit's untested list).
- Two games in a row in one room (`0005`'s vote clear-out), a player who backgrounds the app
  mid-round, and a refresh mid-game (CLAUDE.md → Still open).
- 15 players in one room.
- Everyone pressing Leave together after a game, bar two: one of the two is host (BUG-21).
- The host on the results with fewer than 3 players here: Next round waits, then works again when
  someone comes back (BUG-20).
- The closed-room screen, and the Leave dialog during a live round (Phase 1).
- Press-and-hold on the stub with a real finger, and the docked stub and action bar clear of
  the home indicator. The Locations sheet, including its filter with the keyboard up (3.3,
  3.4).
- The phone keyboard over the stub on the entry tickets, and an invite opened from a share
  sheet (4.3). Share invite and its "Invite link copied" confirmation. The audit said copying
  gave no confirmation, but the code does show one, so check it on a phone.
- The font stand-ins on an iPhone and an Android phone, and the room on a cold load (4.7).
- The home-screen icon on an iPhone (2.7), and the status-bar colour in each theme (5.1).
- VoiceOver or TalkBack on the stub (the secret isn't read out unprompted), reduced motion
  turned on, and a slow network.
- From the 5.2 reviews: the verdict printing and its stamp landing stay smooth with the
  ticket's drop shadow, on an iPhone and an Android phone; on iOS Safari a held button
  shrinks (`:active`) and a hover colour doesn't stick after a tap; a phone turned sideways
  (under 500px tall) scrolls the stub with the page instead of docking it; a right-to-left
  name (Arabic or Hebrew) in the lobby, the vote and the verdict.

### Found in the repo review (2026-12-15)

| # | Found | Goes to |
|---|---|---|
| F1 | `redesign` had never been pushed; a lost disk would have lost Phases 2–5. | Fixed 2026-12-15: pushed, with draft PR #33 into `dev`. |
| F2 | The check scripts and the room harness were only in a session scratchpad. A new session can't see it, and a reboot can clear it. Copied to Downloads on 2026-12-15. | D11 |
| F3 | `npm version minor` on 1.2.1 gives **1.3.0**, but every doc and `0009`'s own comments call the redesign v1.4.0, because 1.3.0 was meant for Phase 1 alone. | D10 |
| F4 | `0009` and the new client must reach production together, and either order breaks rooms in between. After `0009`, the v1.2.1 client's realtime channel (it still listens to `votes`) delivers no events at all, so open tabs stop updating (settings, the round starting, votes) until they reload onto the new client. Before `0009`, the new client fails in the room, because `votes_cast` and `get_my_vote` don't exist yet. There's no down migration, so rolling the client back to v1.2.1 after `0009` gives a room that doesn't update live. `supabase/README.md` used to say only that the vote counts disappear; corrected on 2026-12-15. | 5.6 |
| F5 | A Vercel preview of `redesign` uses production, which lacks `0009`, so its room fails. To test on a preview, point Preview's env vars at `placeless-dev` first. Otherwise test locally. | 5.6, F1 |
| F6 | `README.md`, which is public, still lists Framer Motion, "playful spring-based motion" and the deleted `Button`, `Navbar` and `ThemeToggle`. | Fixed 2026-12-19 (5.5): the stack, features, migrations to `0010`, secret votes and the components. |
| F7 | `docs/known-issues.md` was last reviewed on 2026-12-12 against `0fc84f0`. It doesn't mention `0009` or that votes are secret, and its "only the navbar overflows" and 614 kB bundle warning are out of date. | Fixed 2026-12-19 (5.5): statuses updated for the release, BUG-19 (names) added, the "Still to verify" list renewed. |
| F8 | GEMINI.md's Done list still says framer-motion is installed and Inter is loaded, and its Tech Stack still says React 18 and React Router v6. | Fixed 2026-12-19 (5.5). |
| F9 | `2026-12-12-high-impact-bug-fixes.md` still says "Status: Draft", though everything in it shipped. | Fixed 2026-12-19 (5.5). |
| F10 | `uipro-cli` (tooling) is in `dependencies`, so every Vercel build installs it. | Backlog. Moving or removing it changes dependencies, so ask first. |
| F11 | `.pyc` files under `.gemini/skills/ui-ux-pro-max/scripts/__pycache__/` are committed, and `.gitignore` has no `__pycache__` line. | Backlog |
| F12 | Not recorded as run: Phase 3's `/review-animations` and motion reviewer, the second `/break-ui`, and `/impeccable critique` per screen. | Done 2026-12-19 in 5.2 (see "The 5.2 reviews"). The per-screen critique is covered by the re-audit, which went through every screen. |
| F13 | Two suggestions from 4.2's finish review are still open: the closing "Create a room" is a quiet outline button, and step 2's board stands bare on the counter while the other steps are paper. | Closed. The first was fixed on 2026-12-15 (the page now closes on a compact copy of the ticket). The second is kept as it is (decided 2026-12-19): in the game the players' board sits on the counter and only your stub is paper, and step 2 shows it the same way. |
| F14 | The local `main` is 30 commits behind `origin/main`. 14 old local branches remain, and all their changes are already in `origin/dev` (two were rebased, so git doesn't call them merged). | Pull before 5.6. Deleting the old branches is optional. |

Still open from before, unchanged: BUG-16 (anyone can list open lobbies; no rate limits;
deferred), the `anon` select secrecy check (5.6), Supabase's unused auth, storage and
functions code in the client (about 115 kB, from 4.8), self-hosting Archivo (from 4.7), and
D5 and D7 (Later).

Checked and clean in `src`: no TODOs, no `console.log`, no inline styles, no raw hex, no
default palette classes, no corners outside the shape tokens, and every module is imported.

---

## What the code says about the audit

Every audit claim below was checked against `main` (v1.2.1). Most hold. Four change the plan.

| Audit claim | What the code shows | Effect on the plan |
|---|---|---|
| Six blurred blobs never render | True. [GradientMesh.jsx:19](../../../src/components/GradientMesh.jsx#L19) sits at `-z-10` with no stacking context, so the page wrapper's solid background paints over it. Used on Home, Play, Join and the game room. | Delete it (Task 1.12). Needs D2a: the Hard Rules forbid removing the mesh. |
| Disabled "Need 2 more players" looks live | True. [Button.jsx](../../../src/components/Button.jsx) has no `disabled:` styles, and its hover still scales it 1.08×. | Task 1.5. |
| Live vote counts are visible while voting | True in the UI ([Voting.jsx:38-41](../../../src/components/room/Voting.jsx#L38-L41)). **Also:** every player can read every vote: `votes_select using (true)` ([0002_security.sql:23](../../../supabase/migrations/0002_security.sql#L23)). Hiding counts in the UI stops casual reading, not dev tools. | Task 1.1 hides them in the UI now. Real secrecy needs a migration: D3, Task 3.6. |
| "Make host" collapses names to initials mid-round | True. [Playing.jsx:41](../../../src/components/room/Playing.jsx#L41) passes `onPromote` during rounds. | Task 1.3. |
| Your own vote isn't marked | True. Your own row gets the purple outline; the accused row gets nothing ([PlayerList.jsx:91](../../../src/components/room/PlayerList.jsx#L91)). | Task 1.2. |
| Tied ranks and "1 pts" | True ([Results.jsx:77](../../../src/components/room/Results.jsx#L77), `i + 1`; "pts" hard-coded). | Task 1.7. |
| Unknown URLs render a blank page | True. [App.jsx](../../../src/App.jsx) has no catch-all route. | Task 1.8. |
| `<button>` inside `<a>` | True in [Home.jsx:72-81](../../../src/pages/Home.jsx#L72-L81), [Navbar.jsx:52-60](../../../src/components/Navbar.jsx#L52-L60) and the closed-room state in [GameRoom.jsx:67-69](../../../src/pages/GameRoom.jsx#L67-L69). | Task 1.9. |
| Copying the invite link gives no confirmation | **Not confirmed.** [Lobby.jsx:74-87](../../../src/components/room/Lobby.jsx#L74-L87) swaps the icon to a check and the text to "Invite link copied" for 2 seconds. The audit likely hit the blocked-clipboard fallback (`window.prompt`) in a headless browser. | Check on a real phone. Not a task unless it reproduces. |
| Separate "room not found" from "room closed" | Can't be done client-side. Cleanup deletes rooms, so a mistyped code and an expired room look the same. | Reword the message instead (Task 1.8). |
| Merge "Cruise Ship" and "Ocean Liner" | The list lives in both [locations.js](../../../src/data/locations.js) and [0003_functions.sql:17-19](../../../supabase/migrations/0003_functions.sql#L17-L19), and they must match. | Done 2026-12-23: Ocean Liner is gone (D5, `0012`). |

Also found: [App.css](../../../src/App.css) (184 lines) is imported nowhere (Task 1.15).

---

## The Hard Rules the audit conflicts with

The audit's direction breaks six rules in `CLAUDE.md` / `GEMINI.md` and most of
`DESIGN.md`. The rules win until you change them.

**Replaced on 2026-12-13 (D2)**, in the Ticket stubs form rather than the Departures one:
4px and 10px corners, motion tokens `ease-out` and `ease-drawer` with no springs, Archivo as
the only face, a counter/coral/yellow/navy palette, and a new rule that secrets stay covered
until pressed and held. The table below is the original proposal. Impeccable's own guidance agrees that a
redesign replaces `DESIGN.md` rather than polishing the old look.

| Current rule | The audit asks for | Proposed replacement |
|---|---|---|
| Never remove the gradient mesh from the homepage hero | Delete it; it never renders | Drop the rule. The hero's identity comes from the departures board instead. |
| Never use rounded-rectangle buttons; always pill shape | Stop using pills | Buttons and tiles use the shape tokens in the new DESIGN.md (2–4px corners). |
| Never use sharp corners; min `rounded-2xl` for cards | 2–4px corners on tickets and board tiles | Same as above. |
| Never use linear animations for UI triggers; always `motion.bounce` | Motion only where information changes; no load animations | Motion tokens per purpose (flap, peek, final call). Every one becomes an instant swap under reduced motion. No entrance animation on primary actions. |
| Use Inter (and DESIGN.md's single family) | Inter for body, one display face, one mono | Three faces, each with one job. Inter in two weights only. |
| Brand colours from the Stripe-derived token table | Ink, paper, amber and magenta, where colour means team or state | New token table in DESIGN.md and CLAUDE.md. Every text pair ≥ 4.5:1. |

---

## Decisions needed

| # | Decision | Recommendation | Blocks |
|---|---|---|---|
| D1 | Adopt "Departures" as the organising idea? (Terminal, boarding passes, split-flap boards, wayfinding pictograms. Theme the visuals, not the words: no airline puns.) | **Answered 2026-12-13: no, Ticket stubs instead.** In Task 2.2 the user compared six looks side by side, Departures included, and chose Ticket stubs. | Phases 2–4 |
| D2 | Replace the Hard Rules and DESIGN.md as in the table above | **Answered 2026-12-13: yes**, with the Ticket stubs look. Done in Task 2.6. | Phases 2–4 |
| D2a | Drop only the gradient-mesh rule now, so Phase 1 can delete the blobs | **Answered: yes** (2026-12-13). Rule removed from CLAUDE.md, GEMINI.md and DESIGN.md. | Task 1.12 |
| D3 | Make votes secret on the server: a migration that hides who voted for whom until the vote closes and exposes only "N have voted" | **Answered 2026-12-13: yes.** `0009_secret_votes.sql`: the browser can't read `votes`; the room shows only `votes_cast`; `get_my_vote` returns your own vote; after the round, `get_results` returns the votes in the order cast, how the round ended and the Spy's guess. Runs on production when v1.4.0 deploys (the v1.2.x client reads `votes` directly). | Tasks 3.6, 3.7 |
| D4 | Show the full destination list to every player during a round (as Spyfall does), so the spy can study it without it being a tell | **Yes.** Static data; no server change. Update the Rules page and the requirements doc. | Task 3.4 |
| D5 | Replace "Ocean Liner" (too close to "Cruise Ship") with a distinct destination | **Done 2026-12-23:** removed, not replaced. The maintainer also removed Embassy, Medieval Tournament, Polar Station and Theater, and renamed Movie Studio to Movie Theater and Service Station to Gas Station: 28 locations, in `0012` and `locations.js`. | Phase 5 |
| D6 | Add `playwright-core` as a dev dependency so `/fix-layout-shift` can run | **Yes, once the new fonts are in.** Dev-only. | Task 4.7 |
| D7 | Pictograms for the destinations (28 since 2026-12-23): our own SVG set, or a licensed one? | **Our own, after launch.** Ship destinations as display type first. The 1974 DOT symbols are public domain but cover few of our destinations. | Phase 5 |
| D8 | Make dark the default theme (today it follows the system setting) | **Answered 2026-12-13: follow the device setting** until the player picks a theme; the pick is saved (`placeless_theme`). The no-flash script in `index.html` already worked this way; `useTheme` didn't (it saved the device's theme on the first visit) and was fixed in Task 4.1. **Light theme: kept and designed** (2026-12-13): the same tickets on a day counter (#d7ddf3). | Task 2.4 |
| D9 | Release shape | Phase 1 alone as **v1.3.0**. Phases 2–4 on one `redesign` branch with Vercel preview URLs, released together as **v1.4.0**, or 2.0.0 if you want to mark it. A half-redesigned site would look broken. **Changed in practice (recorded 2026-12-15):** Phase 1 was merged into `dev` (PR #32) but never released, and the redesign rebuilt every screen it touched, so Phase 1 ships inside the redesign release. Nothing called 1.3.0 has shipped. | Releases |
| D10 | Version number of the redesign release | **Open.** Recommend **v1.4.0**, as planned: run `npm version 1.4.0 --no-git-tag-version`, because `npm version minor` on 1.2.1 gives 1.3.0 (F3). Every doc and `0009`'s comments already say v1.4.0, and a skipped number costs nothing. The other choice is 1.3.0, which means changing those mentions in 5.5. | 5.6 |
| D11 | Bring the check scripts and the room harness into the repo | **Open.** Recommend yes, after the release, as `tools/checks/` (a new folder, so it needs a yes) with the machine paths made relative. Until then they stay in Downloads (F2). | — |
| D12 | A colour for the Spy's side, so a Spy win and a players' win don't look the same (re-audit item 3) | **Answered 2026-12-15: magenta** (#f96bee) paper with navy ink (6.2:1), on public screens after a round only: the verdict ticket's body and the "Spy wins" stamp. Never during a round (the No Tell Rule). | 5.2 |
| D13 | A data face for codes, the timer and totals (re-audit, Typography) | **Answered 2026-12-15: add IBM Plex Mono** (500 and 700, Google Fonts) for data only. This changes the one-typeface Hard Rule in CLAUDE.md and GEMINI.md and DESIGN.md's "no monospace". No new npm dependency: it's a font link, with a fallback stand-in so nothing moves. | 5.2 |
| D14 | The 33 location stamps (re-audit item 9) | **Answered 2026-12-15: later, as their own task**, with D7 (the "Later" row). There are 28 since 2026-12-23. | Later |
| D15 | Joining first on phones (re-audit item 5) | **Answered 2026-12-15: one name field, and Join a room in the header at every width.** The homepage ticket keeps create on the body and join on the stub, with one shared name; under 600px the theme switch moves to the footer to make room. | 5.2 |

---

## Ground rules

- One branch per phase, off `dev`. PR into `dev`, then `dev` → `main` with a version bump
  (see CLAUDE.md, Releases). Commit and push only when asked.
- The rewritten Hard Rules and DESIGN.md decide (D2, 2026-12-13). Skills advise. A screen
  keeps its old look until its Phase 3–4 task rebuilds it whole.
- Every UI change is checked at 375, 768 and 1440px in both themes. Use
  `.claude/skills/impeccable/scripts/impeccable shot <page>`. On Windows without `sh`, use
  `.claude/skills/impeccable/scripts/impeccable.cmd`.
- `npm run lint` and `npm run build` stay clean.
- No new npm dependency without a yes (D6 is the only one planned). Google Fonts links are
  not npm dependencies. Self-hosted fonts keep their licence file next to them.
- Any migration: ask first, then hand you the SQL plus verification queries (production only).

---

## How the skills split the work

**Impeccable decides what it looks like and says. Emil's skills decide how it moves and
feels in the hand. Taste-skill gives a second opinion on the homepage only.**

| Skill | Used for | Phase |
|---|---|---|
| `/impeccable init` | Write PRODUCT.md: audience, surfaces, voice. Input: the audit, the requirements doc, the rules copy. | 2 |
| `/impeccable shape` → new-work | Choose and specify the replacement "world" (Departures); this replaces DESIGN.md | 2 |
| `/impeccable generate` · `/prototype` | 2–3 real variants of the reveal screen and the hero, flipped through live, to settle D1 | 2 |
| `/impeccable typeset` · `colorize` · `layout` | Type scale and faces; the ink/paper/amber/magenta system with contrast checks; grid and hierarchy | 2–4 |
| `/impeccable clarify` | All copy: the voice table in the audit, errors, "1 pts", verdicts, the 404 | 1, 4 |
| `/impeccable harden` · `onboard` | Error, empty and edge states: join validation, 404, closed room, waiting states | 1, 4 |
| `/impeccable audit` | Accessibility, contrast, invalid HTML and responsive checks at the end of each phase | 1, 5 |
| `/impeccable critique` | Score each screen. The re-score against the audit is the finish line. | 3, 5 |
| `/impeccable polish` · `optimize` | Final pass; bundle and paint cost | 4, 5 |
| `/impeccable document` + impeccable-documenter agent | Rewrite DESIGN.md from the shipped code, not from intentions | 5 |
| impeccable-finish-reviewer · impeccable-motion-reviewer agents | Independent check of the build against the approved comps and of the captured motion | 3, 5 |
| `/remove-animations` | Delete the load fades, the hidden mesh, the hover tilt and hover scaling. Keep motion off keyboard input. | 1 |
| `/emil-design-eng` | Press, hover, disabled and copied states; the row menu for "Make host" | 1, 3 |
| `/break-ui` | 15 players, 20-character names, emoji, every badge at once, on the player list and results | 1, 3 |
| `/mobile-native` | Fixed bottom action bar, safe areas, no zoom on the code input, tap highlight, `100vh` | 3, 4 |
| `/gestures` · `/interrupt-ui` | Press-and-hold to peek at your ticket. It tracks the finger, can be let go mid-animation, and has a keyboard path. | 3 |
| `/animate` · `/choreograph` | Split-flap flips, the final-call timer, and the vote reveal flipping in one at a time about 400ms apart | 2–4 |
| `/apple-design` | Reduced-motion behaviour and the physical feel of the peek | 3 |
| `/review-animations` · `/animation-performance` | Review every new motion; keep flips on composite-only properties | 3, 4 |
| `/fix-layout-shift` | Layout shift from the two new web fonts (needs D6) | 4 |
| `/learn-taste` | Turn corrections made during the build into DESIGN.md rules. It writes to DESIGN.md, so confirm first. | 5 |
| `/taste-skill:design-taste-frontend` | **Review only** of the homepage against templated, generic patterns. Don't let it build. Its house rules (a load entrance on every hero, stock photographs, shader scenes for "gaming" sites) contradict the audit and Departures. | 4 |
| Not used | `/ask-sonner` and `/pick-ui-library` (both lead to new dependencies). An inline "Link copied" needs no toast library. | — |

---

## Phase 1: Game-night fixes (merged into `dev`; ships with the redesign)

Only behaviour and states that will survive the redesign. Restyling the purple look is
wasted work (Impeccable: "never split the difference into polish on the discarded look").
Task titles follow the Linear format, so they can be copied over as tickets.

| # | Task | Priority | Files | Skill | Done when |
|---|---|---|---|---|---|
| 1.1 | [Game] Hide live vote counts until the vote closes | Urgent | `Voting.jsx`, `PlayerList.jsx` | `/emil-design-eng` | **Done 2026-12-13**, merged into `dev` (PR #32), not yet released. No per-player count renders while voting. Only "2 of 3 voted" shows. |
| 1.2 | [Game] Mark the chosen suspect and label your own row | Urgent | `Voting.jsx`, `PlayerList.jsx` | `/emil-design-eng` | **Done 2026-12-13**, merged into `dev` (PR #32), not yet released. After voting, the accused row is clearly selected. Your row says "You" in text, not the selection style. |
| 1.3 | [Game] Hide host management during rounds | Urgent | `Playing.jsx`, `PlayerList.jsx`, `Lobby.jsx` | `/emil-design-eng` | **Done 2026-12-13**, merged into `dev` (PR #32), not yet released. No "Make host" outside the lobby. In the lobby it sits in a row menu. |
| 1.4 | [Game] Keep vote-request markers beside player names | Urgent | `PlayerList.jsx` | `/break-ui` | **Done 2026-12-13**, merged into `dev` (PR #32), not yet released. At 375px with 15 players and 20-character names, no name collapses to an initial and no badge overlaps it |
| 1.5 | [Game] Give buttons a real disabled state with a stated reason | Urgent | `Button.jsx`, `Lobby.jsx` | `/emil-design-eng` | **Done 2026-12-13**, merged into `dev` (PR #32), not yet released. Disabled buttons look disabled, don't animate, and show the reason as text above |
| 1.6 | [Game] Confirm before leaving mid-round | High | `GameRoom.jsx` | `/impeccable clarify` | **Done 2026-12-13**, merged into `dev` (PR #32), not yet released. Leave asks for confirmation during `playing` and `voting`, and explains that a spy who leaves loses the round |
| 1.7 | [Game] Share tied ranks and pluralise points | High | `Results.jsx`, `PlayerList.jsx` | `/impeccable clarify` | **Done 2026-12-13**, merged into `dev` (PR #32), not yet released. Equal scores share a rank; "1 pt" / "2 pts" |
| 1.8 | [Site] Add a not-found page with a code entry | High | `App.jsx`, new `pages/NotFound.jsx`, `GameRoom.jsx` | `/impeccable harden` | **Done 2026-12-13**, merged into `dev` (PR #32), not yet released. Unknown URLs show the nav, a message and a code field. The closed-room text reads "doesn't exist or has closed". |
| 1.9 | [Site] Replace buttons nested in links with styled links | High | `Button.jsx`, `Home.jsx`, `Navbar.jsx`, `GameRoom.jsx` | `/impeccable audit` | **Done 2026-12-13**, merged into `dev` (PR #32), not yet released. No `<button>` inside `<a>`; one tab stop per action |
| 1.10 | [Site] Show field errors on the Play and Join forms | Medium | `PlayHub.jsx`, `JoinRoom.jsx`, `useRoom.js` | `/impeccable harden` | **Done 2026-12-13**, merged into `dev` (PR #32), not yet released. Visible labels; errors sit next to their field; an empty submit says why |
| 1.11 | [Site] Remember the player's name between visits | Medium | `lib/player.js`, `PlayHub.jsx`, `JoinRoom.jsx` | — | **Done 2026-12-13**, merged into `dev` (PR #32), not yet released. The name field is prefilled from `localStorage` |
| 1.12 | [Site] Delete the hidden gradient mesh and the load-in animations | High | delete `GradientMesh.jsx`; `Home.jsx`, `PlayHub.jsx`, `JoinRoom.jsx`, `GameRoom.jsx`, `Navbar.jsx` | `/remove-animations`, `/animation-performance` | **Done 2026-12-13**, merged into `dev` (PR #32), not yet released. Headline and buttons are visible on first paint; no animated blobs. **Needs D2a.** |
| 1.13 | [Site] Correct the stats labels and the "Identify" step | Medium | `Home.jsx` | `/impeccable clarify` | **Done 2026-12-13**, merged into `dev` (PR #32), not yet released. "3–15 minute rounds", "33 locations", and non-spies told they see a location, not a role |
| 1.14 | [Site] Raise purple text contrast on dark backgrounds | Low | room components | `/impeccable audit` | **Dropped 2026-12-15:** the purple is gone, and 5.1 found no AA failure. Only if Phase 4 is more than about three weeks away. Otherwise the new palette replaces it. |
| 1.15 | [Infra] Delete the unused `App.css` | Low | `src/App.css` | — | **Done 2026-12-13**, merged into `dev` (PR #32), not yet released. File gone; build unchanged |

**Verify:** `/impeccable audit` on the room and entry pages. `/break-ui` on the player list.
Then a real-phone game with 3+ players, which also covers the open playtest item in
CLAUDE.md (two games in a row, backgrounding, refresh mid-game).

### Phase 1 progress (2026-12-13)

Built: 1.1–1.13 and 1.15. Skipped: 1.14, until the Phase 4 date is known.

Checked so far: lint and build are clean. The forms were checked in headless Chrome:
labels, the remembered name, the uppercase code, field errors, focus moving to the bad
field, and the ARIA wiring. The room components were checked in a throwaway harness with
fake data at 375px. With 15 players and 20-character names, the narrowest name is 151px
and nothing overflows. Also checked there: the "Your vote" mark, the host menu (Escape,
outside click, focus return), tied ranks, "1 pt", and the stated reason on the disabled
Start button. Still needs a real game: the closed-room screen, the Leave dialog in a live
round, and the whole flow on a phone.

New files: `components/TextField.jsx`, `components/room/LeaveConfirm.jsx`,
`components/room/PlayerMenu.jsx`, `components/room/Points.jsx`, `pages/NotFound.jsx`.
Deleted: `components/GradientMesh.jsx`, `App.css`.

**Update (2026-12-15):** Phase 1 was committed as `2b30149` and merged into `dev` through
PR #32 on 2026-12-13. It was never released on its own, so it reaches players with the
redesign (D9). 1.14 was dropped: the purple is gone, and 5.1 found no AA failures. The
redesign has since rebuilt or replaced most of the files Phase 1 touched. `TextField.jsx`,
`Points.jsx`, `PlayerList.jsx`, `Button.jsx` and `Navbar.jsx` are gone. The Leave dialog
(4.4), the 404 (4.3), the lobby and the results (3.2, 3.7) are rebuilt. What carries over is
the behaviour each task asked for. Its checks in a real game are in the 5.4 list (Where we
are).

---

## Phase 2: Direction and design system (no game-logic changes)

| # | Task | Skill | Done when |
|---|---|---|---|
| 2.1 | [Docs] Capture product context in PRODUCT.md | `/impeccable init` | **Done 2026-12-13.** PRODUCT.md names the audience (friends on a video call, phone first) and the mode per surface: room = Operate, home = Persuade, rules = Read. The voice is the rules page's. |
| 2.2 | [Design] Prototype the reveal screen and the hero in the Departures world | `/impeccable shape`, `/impeccable generate` or `/prototype` | **Done 2026-12-13:** the user chose Ticket stubs over Departures (D1). You've picked one variant of each from 2–3 real ones. D1 is answered. |
| 2.3 | [Design system] Load Archivo and define the type scale | `/impeccable typeset` | **Done 2026-12-13.** Archivo (`wdth,wght@62..100,400..900`) loads in `index.html`. The nine `--text-*` tokens in the CLAUDE.md table exist in `@theme`. Inter stays until the last old screen is rebuilt. |
| 2.4 | [Design system] Add the ticket colour tokens | `/impeccable colorize` | **Done 2026-12-13.** The colour tokens in the CLAUDE.md table exist in `@theme`, and Tailwind's default palette is cleared except `white`. Paper and counter tokens for both night and day, as in the CLAUDE.md table; the theme switch keeps working. The pairs listed in DESIGN.md stay ≥ 4.5:1. The default theme (D8) is decided. |
| 2.5 | [Design system] Define the shape, motion and paper utilities | `/animate` | **Done 2026-12-13.** `rounded-control`, `rounded-ticket`, `ease-out` (strong curve) and `ease-drawer` exist. `@utility` classes draw perforations, notches and the cover hatch. Each motion has a reduced-motion fallback. |
| 2.6 | [Docs] Rewrite DESIGN.md, the CLAUDE.md Hard Rules and token table, and GEMINI.md | Impeccable new-work | **Done 2026-12-13.** DESIGN.md is a seed from the approved prototypes; nothing still mentions Stripe or Sohne as current. |
| 2.7 | [Design] Design the ticket wordmark and favicon | `/impeccable shape` | **Done 2026-12-14.** `public/logo.svg` is the homepage ticket in small, drawn on a 16px grid: a coral body, a yellow stub, notches and three holes at the tear. It reads at 16px on light and dark tabs. `public/apple-touch-icon.png` (180px, the ticket on the night counter, opaque) and `public/favicon.ico` (16 and 32px) are new and linked in `index.html`. The wordmark stays live text in Archivo, so there is no `src/assets/logo.svg`: the unused Vite leftovers (`src/assets/logo.svg`, `public/favicon.svg`, `public/icons.svg`) were deleted. |

**Progress (2026-12-13, `redesign` branch):** 2.1 done. `PRODUCT.md` is written. The
interview confirmed: players use both video calls and shared rooms, so secret screens must
be safe from a glance. Audiences are friend groups (primary) and classrooms and clubs.
Success means groups come back.

2.2 done (2026-12-13). The user compared six looks on Impeccable's decision page (Picture
signs, Face-down cards, Ticket stubs, Instant photos, Departures, and a standard party-game
look) and chose **Ticket stubs**. That answers D1.
- The world: a night-blue counter (#17204a) and coral ticket stock (#ff6b4a) with a yellow
  stub (#ffc83d), printed in navy ink. Perforations and edge notches divide regions, and
  printed fields set a small label over a condensed value. Type is Archivo, from 66% width
  for display to normal width for body.
- The homepage: one big ticket. Its body holds the headline, four printed fields and the
  Create a room form. The perforated stub holds Join with a code.
- The round screen: timer and room at the top, then the player list, with vote requests lit
  yellow until a vote starts. Your location sits in a coral stub docked at the bottom,
  covered until you press and hold.
- The direction contract is in `.impeccable/surfaces/src-pages-home-jsx.md`. The sketches
  are working files, not in the repo.
- Tasks 2.3–2.5 and 2.7 were written for Departures; they are re-scoped in the table above
  (Archivo widths and no mono; counter, coral, yellow and navy; perforations, notches and the
  peek; a ticket wordmark).
- After 2.2 the round-screen prototype gained a wide layout (players as a board of tiles
  beside the stub, from 760px) and a pick-then-confirm guess screen with a filter. Both are
  in DESIGN.md.

2.6 done (2026-12-13). The user answered D2: replace the rules with the ticket look.
`DESIGN.md` was rewritten as a seed from the two prototypes (tokens, rules, components and
the contrast of every text pair). The design Hard Rules, the token table and the Design Skills
note were rewritten in `CLAUDE.md`, and the rules and table mirrored in `GEMINI.md`. The new
rules apply to new and rebuilt code; old screens keep their look until rebuilt.

Light theme designed (2026-12-13), at the user's request. The tickets stay the same; only the
counter changes: a day counter (#d7ddf3) with near-white rows and ink text. Yellow and coral
stock fail as text on it, so by day the vote button rests in ink and fills yellow once
asked, the vote status sits on a yellow label, and coral printed on the counter turns deep
coral (#a82f17). Both prototypes switch themes, the homepage has a Dark/Light switch in its
top band, and every pair was contrast-checked. Recorded in DESIGN.md and the token tables.

D8 answered (2026-12-13): the theme follows the device setting until the player picks one.
`useTheme` and the no-flash script already did this, so only the docs changed.

2.7 done (2026-12-14). The wordmark stays live text, so the task came down to the favicon.
The user compared six sketches at 16–48px on light and dark tabs, beside other sites' real
tabs:
- Three in the ticket look: the homepage ticket, the wordmark's P on a notched stub, and a
  stub on a night-blue tile.
- Three without it: a side-eye, the P as a speech bubble, and four players with one hollow.

A look at other sites' favicons shaped the second set. Games that read at 16px show their
core object (GeoGuessr's pin, chess.com's pawn). Brands that are only a wordmark use one
letter or one plain shape. A pin (GeoGuessr), a spy in a hat (Codenames) and a P in a red
circle (Pinterest) were already taken.

The user chose the homepage ticket. The two-tone block and notches give it its outline at
16px. Of three perforation choices, three bigger holes still read as a tear line at that
size, where four small ones blurred.

2.3–2.5 done (2026-12-13), in `index.html` and `src/index.css`. The class names are listed in
the CLAUDE.md token section.
- 2.3: Archivo loads with Inter in one Google Fonts request. `font-archivo` and the nine
  `text-*` tokens exist (display is `clamp(46px, 6.6vw, 96px)`, as in the prototype).
- 2.4: the palette is cleared except `white`. The paper colours are plain `@theme` tokens. The
  counter colours are `@theme inline` tokens reading `--counter-*` variables: day values on
  `:root`, night values on `.dark`. The disabled fill and label have separate values through
  Tailwind's `--background-color-*` and `--text-color-*` namespaces. The old ink is now
  `ink-legacy`.
- 2.5: `rounded-control`, `rounded-ticket`, `ease-out`, `ease-drawer`; the utilities
  `perforation-x`/`-y`, `holes-*`, `notch-x`/`-y` and `hatch`; `press` and the
  `animate-window-in`/`sheet-in`/`fade-in` tokens, each with its reduced-motion version.
- Tailwind now scans only `index.html` and `src/`. Before, it also read the docs and the
  vendored skills, and shipped about 13 kB of utilities nothing used. The CSS bundle went
  from 42.4 to 29.2 kB.
- Checks: lint and build pass. All 128 rules that left the CSS were checked against `src/`;
  none is used. Home, Play, How to Play and Join look the same as before, by night and by day,
  on desktop and phone. A specimen page rendered every new token and utility in both themes.
- Not yet tokens: the shadows in DESIGN.md (ticket, stub beside the board, docked stub,
  backdrop), which also change between night and day. Added the same day (see below).

DESIGN.md finished for Phase 3 (2026-12-13). It keeps everything from the seed and adds:
- Frontmatter that matches `src/index.css` (every colour checked against the code), a
  `components` group, and the sidecar `.impeccable/design.json` (shadows, motion,
  breakpoints, nine component snippets and the narrative, copied verbatim).
- The shadow and backdrop tokens in code: `drop-shadow-ticket`, `drop-shadow-stub`,
  `shadow-docked` and `backdrop:bg-backdrop`, switching between night and day.
- Components Phase 3 needs: the room bar with the timer's last 30 seconds and the connection
  state, notices, field errors, the row menu, number settings, the site header, printed
  fields, the stub through the game (lobby, round, vote, result), the vote as
  pick-then-confirm in yellow, and the verdict ticket with its reveal. These are derived from
  the system and haven't been prototyped.
- Two changes to the approved round prototype, under a new **No Tell Rule** (a glance at any
  screen gives no role away): the Spy's secret is printed in white like a location, not
  yellow; and the Spy-only "Guess the location" button is replaced by a Locations button
  everyone has, with the guess made inside that sheet.
- No filled button on the counter: primary actions sit on paper as ink buttons.
- Phase 3 and 4 rows that still described Departures (mono tiles, a magenta redaction bar,
  an amber pulse, a departures board, "destination") are re-scoped to match.
- The user accepted all six of these decisions on 2026-12-13 (the No Tell Rule's two
  changes, the verdict ticket, the timer without a pulse, primary actions on paper, and
  plain notices). Phase 3 builds them as written.

Note: the audit also suggested Departure Mono for "more character". It no longer applies: the
Ticket stubs look uses Archivo alone, with no monospace (DESIGN.md → Typography).

---

## Phase 3: Game screens: the three moments (Operate mode)

| # | Task | Files | Skill | Done when |
|---|---|---|---|---|
| 3.1 | [Game] Rebuild the room top bar as a status strip | `GameRoom.jsx` → new `components/room/RoomBar.jsx` | `/impeccable layout` | **Done 2026-12-13.** Shows the code, round, timer and connection state. Leave sits apart from them. |
| 3.2 | [Game] Redesign the lobby around your stub | `Lobby.jsx` | `/impeccable new-work`, `/choreograph` | **Done 2026-12-13**, with `NumberSetting.jsx` and a restyled `PlayerMenu.jsx`; the board gained a lobby mode (no points, a "Make host" menu on rows), and `useGameRoom` stopped reading the `votes` table (below). **Decided:** "Make host" isn't offered for an away player, since the 90-second handover would move host straight back. **Found:** after `0009`, a realtime channel that still listens to `votes` joins but delivers nothing at all, so the hook dropped that listener and reads `votes_cast` and `get_my_vote` instead; the old vote screen uses them until 3.6. The room code is a printed field on your stub, with "Share invite" as the primary ink button and the host's "Start the round" (disabled with its reason until 3 players are here). Players appear as they join, with no entrance animation. Host settings are number settings in one row the host can open. |
| 3.3 | [Game] Build the stub reveal with press-and-hold to peek | `RoleCard.jsx` | `/gestures`, `/interrupt-ui`, `/apple-design` | **Done 2026-12-13**, with `Stub.jsx` (the coral paper 3.2 and 3.6 reuse); the stub docks on phones, and 3.4 moves it beside the board. Hidden by default. Hold (touch, mouse or keyboard) to show; release to hide. Can be interrupted mid-lift. The Spy's stub differs only in its words (DESIGN.md, the No Tell Rule). A 120ms fade under reduced motion. A screen reader doesn't announce the secret unprompted. |
| 3.4 | [Game] Lay out the round with a fixed action bar and a shared Locations sheet | `Playing.jsx` | `/mobile-native`, `/impeccable layout` | **Done 2026-12-13**, with `RoomFrame.jsx` (the frame every phase shares; the old lobby, vote and result sit in it until 3.2, 3.6, 3.7), `PlayerBoard.jsx` and `LocationsSheet.jsx`; the room bar is split into the bar and its head, the phase slide is gone, and `index.html`/`index.css` gained the mobile-native baseline. **Decided:** tapping a place does the same visible thing for everyone (it fills coral and the bar asks "Guess Beach?"); only the Spy's confirm sends a guess, and anyone else's closes the sheet with "Only the Spy can guess, so nothing was sent." The Rules page says everyone can open the list (D4). "Ask for a vote" and "Locations" are in a bar clear of the safe area, the same for every player (the No Tell Rule). Everyone can open the Locations sheet (D4); the Spy picks and confirms a guess in it. Decide what tapping a place does for other players. The sheet has a fixed height. |
| 3.5 | [Game] Add the final-call timer state | `Timer.jsx` | `/animate` | **Done 2026-12-13**, with 3.1 (the timer lives in the room bar). Turns coral (deep coral by day) for the last 30 seconds with a 200ms colour change. No pulse. Screen readers hear "30 seconds left" once. |
| 3.6 | [Game] Build pick-then-confirm voting with a one-by-one reveal | `Voting.jsx`, `Results.jsx`, `useGameRoom.js`, migration `0009` (D3) | `/choreograph`, `/interrupt-ui` | **Done 2026-12-13** for the vote itself, with a yellow tone on `Stub.jsx`, a picking mode on `PlayerBoard.jsx` and the stub's button styles shared in `stubButtons.js`; `0009` and the hook change shipped with 3.2. The stub stays the same height while you pick, so it never covers the row you just picked; "Not yet" returns focus to that row. **Decided:** the host's "Skip & reveal now" is now "Close the vote now", two steps like every consequential choice, and sits under the players since it's rarely needed (How to Play updated). **Moved to 3.7:** the one-by-one reveal, which prints on the verdict ticket's yellow stub. Picking a player fills their row yellow, and the stub turns yellow to confirm. During voting only the number voted is readable, by the UI and by the API. At close, the votes print one at a time, 400ms apart (all at once under reduced motion). |
| 3.7 | [Game] Redesign results as the verdict ticket | `Results.jsx` | `/impeccable bolder`, `/impeccable clarify` | **Done 2026-12-13**, with the reveal moved here from 3.6 and the `print-in` animation token in `index.css`; `PlayerList.jsx` and `Points.jsx` are gone, and the serial moved to `serial.js` so the ticket can print it. **Decided:** the verdict covers every way a round ends (caught, got away on a tie or the wrong player or no votes, a right or wrong guess, the Spy leaving), each written for the Spy and for everyone else; the host's Next round and the standings print with the verdict, so the points don't give it away early; a refetch of the same results doesn't replay the reveal. Your stub grows into the verdict ticket. The personalised verdict is the headline ("You were caught"), the Spy's name second, then printed fields for the Spy, the location and the guess. The yellow stub holds the votes, which print one at a time, 400ms apart (all at once under reduced motion), from `get_results`' `votes` (moved here from 3.6). Standings below in serial numerals. |
| 3.8 | [Game] Use the extra width on laptops | room components | `/impeccable adapt` | **Done 2026-12-13**, with `LocationsPanel.jsx`, a `beside` column on `RoomFrame.jsx`, a `roster` mode on `PlayerBoard.jsx`, and the sheet's filter and place buttons moved to `placeStyles.js` so the sheet and the panel can't drift apart (`useFocusAfterRender` moved from `Voting.jsx` to `src/hooks` for the same reason). **Decided:** in the round from 1024px the room is three columns: who on the left (the vote status, Ask for a vote and the players as rows), where in the middle (the list, its heading level with the vote status, three alphabetical columns of places), you on the right (your stub). The Locations button goes at that width. Picking a place arms your stub as a vote does ("YOUR GUESS", "Guess Beach?", Not yet), at the covered stub's height; the confirm sends only for the Spy, as in the sheet. The list comes last in keyboard order, so the stub isn't 33 tab stops away. The lobby, the vote and the result keep the two-column board. How to Play's sentence about the Locations button now covers laptops. At ≥1024px the locations list sits beside the players. |

**Verify:** `/review-animations` and the impeccable-motion-reviewer agent on every new
motion. `/break-ui` again. `/impeccable critique` per screen. A live game with 3+ players
on real phones.

**Status (2026-12-15):** each task's own suites ran and pass (Where we are). None of the
four reviews above was recorded as run, so 5.2 runs them (F12). The live game on phones is
in the 5.4 list.

---

## Phase 4: Marketing and reading pages

| # | Task | Files | Skill | Done when |
|---|---|---|---|---|
| 4.1 | [Site] Replace the floating glass nav with a thin text header | `Navbar.jsx` | `/impeccable distill` | **Done 2026-12-13**, as `SiteHeader.jsx` and `ThemeSwitch.jsx` (`Navbar.jsx` and `ThemeToggle.jsx` are gone). The five old pages mount it, with their top padding cut by the old nav's height so their content stays put until 4.2–4.4. **Decided:** the links are the prototype's "How to play" and "Join a room" (to `/play/join` for now; on the homepage it becomes a jump to the stub in 4.2); the current page's link is underlined; keyboard focus rings the whole switch and underlines the focused word; under 360px the edges, wordmark (22px) and gaps tighten so it stays on one line at 320px. **Found:** `useTheme` saved the device's theme on the first visit as if it were a pick, so the page stopped following the device (against D8). It now saves only a pick and follows the device live until then. Wordmark left; Rules and theme toggle inline at every width; no blur, no pill, no hamburger |
| 4.2 | [Site] Rebuild the homepage around joining and a sample round | `Home.jsx`; delete `FeatureCard.jsx` | `/impeccable new-work` (Persuade), `/choreograph`, taste-skill review | **Done 2026-12-13**, with `EntryTicket.jsx` (the ticket), `CodeInput.jsx` (built here for 4.3 to reuse), `SampleRound.jsx` and `SitePage.jsx` (the counter, header, page and footer every site page will share); `Stub.jsx` and `RoleCard.jsx` gained a `sample` prop that stands the stub up instead of docking it, and on the homepage the header's "Join a room" focuses the first code box. **Decided:** the stub has its own "Your name" field, kept in step with the body's; "A round in thirty seconds" shows the real game pieces in made-up sample data, and the first one, the stub, can really be held to read "Beach" (the other three are inert); the stub's hint says "four letters or numbers", since room codes include digits; pasting an invite link into the code boxes fills in its code. For 4.3, an invite link will open a join-only version of the same ticket. Impeccable's finish review: ship, with no material fixes. Its suggestions, not done: between 600 and 979px the upright ticket stretches to the page width (cap it, or keep the form on one row); the closing "Create a room" is a quiet outline button; step 2's board stands bare on the counter while the other steps are paper. The taste-skill review wasn't run: the finish review covered the page. The ticket from the approved prototype: create a room on the coral body, join with a code on the yellow stub. Below: "A round in thirty seconds", the locations list, a rules summary and the footer. Nothing moves on load. |
| 4.3 | [Site] Merge Play and Join into one entry form | `PlayHub.jsx`, `JoinRoom.jsx`, `components/CodeInput.jsx` (built in 4.2) | `/mobile-native`, `/impeccable harden` | **Done 2026-12-13.** `/play` is the homepage's `EntryTicket` on its own. `/play/join` is the same ticket with the cursor in the first code box, the whole stub on screen, and any part of a code the link carried. `/play/join?code=K7RD`, where every invite lands (`/room/K7RD` sends anyone not yet in the room there), opens `InviteTicket.jsx`: "Join room K7RD", then only Your name and Join the room; the stub prints the code; "Start a new room instead" is a link under the ticket. The ticket's frame, printed fields and errors moved to `Ticket.jsx` and `ticketStyles.js`, which all three share. The 404 page (`NotFound.jsx`, not in this row's files, but the last other screen with a code field) was rebuilt as a lone yellow stub with the code boxes; Go to the room opens `/room/CODE`, which takes a seated player back in, sends anyone else to the invite ticket, and says so when the room has closed. `TextField.jsx` is gone: nothing used it any more. **Decided:** the button keeps the homepage's "Create a room", not "Start a room"; the name stays one field per half, kept in step and remembered, as on the homepage; a code the server turns down on the invite ticket reads "Room not found. Check the code with your host, or type a different one" (a link to Join); a name typed on one ticket comes along to Play or Join; the header's "Join a room" goes to the code boxes on any page that has them. **Found:** pasting a real invite link (`…/room/K7RD`) into the code boxes filled them with "HTTP", because the 4.2 paste handler only knew `?code=`; fixed. **Checks:** 88 in headless Chrome, with the room requests answered by fakes so nothing reached the database; the homepage's 40 and the site's 58 still pass. Still owed on real phones: the keyboard over the stub, and an invite opened from a share sheet. **Not done:** a `theme-color` for each theme, so the phone's status bar matches the counter (`/mobile-native`). It's site-wide, and the theme is a class the player can switch, so it belongs with `useTheme`. One remembered name field, then "Start a room" or a four-box code input. Code boxes auto-advance and accept paste, with no animation on typing. `/play` and `/play/join?code=` both still work. |
| 4.4 | [Site] Reset the Rules page as a reference document | `HowToPlay.jsx` | `/impeccable layout`, `typeset` (Read) | **Done 2026-12-13.** One grid for the page: the six steps share one left edge, each number hangs in its own column to the left (beside the heading on phones), the key rule in each step is bold, and the edge cases are labelled margin notes, beside the rule from 1100px and under it below that. "Who wins a round?" is `OutcomeBoard.jsx`, the homepage's board, which both pages now share (its words were already the same). **Decided:** the copy moves, it isn't rewritten. The Locations sentences (already updated for D4 in 3.4) became the step's "Locations" note, so the step now says the Spy can "pick a place from the list of locations"; away players (steps 5 and 6), ties and the new game became notes, and step 6's note says "Once the vote has been open" because its "it" lost its sentence. The title and button are in sentence case ("How to play", "Start a game"), like the header link. **Found:** the Leave dialog (`LeaveConfirm.jsx`) was still in the old look, with a spring, 32px corners and Inter. It is now a native `<dialog>`: a sheet on phones, a window from 760px, Stay focused and last, no animation when opened from the keyboard. With it, nothing used `Button.jsx` (deleted) or framer-motion, so Inter, the old purple tokens and `ss01` came out of `index.html` and `index.css`; 11 screens compared pixel for pixel before and after were identical. The bundle went from about 620 to 524 kB. framer-motion (with motion-dom and motion-utils) was then uninstalled at the maintainer's OK; the bundle didn't change. **Checks:** the rules page's 53 and the Leave dialog's 23 in headless Chrome; the homepage's 40, the site's 58, the entry flow's 88 and the room's 273 (round, stub, vote, lobby, wide, result) still pass. Numbered sections with hanging numerals, bold key rules, edge cases as margin notes. "Who wins a round?" set as a board. Copy unchanged except for D4. |
| 4.5 | [Site] Rewrite the marketing copy in the rules page's voice | all marketing pages | `/impeccable clarify` | **Done 2026-12-13.** Every line in the audit's voice table was already replaced or cut by the screen rebuilds: the hero (4.2), the subhead (the ticket's printed fields and the terms line, 4.2), "four simple steps" ("A round in thirty seconds", 4.2), "Choose your path" and "Enter your details" (cut with the old Play page, 4.3), "THE LOCATION IS" ("Your location", 3.3), "ROUND 1 OF 5 · PLAYERS WIN" (the personal verdict, 3.7), the footer tagline (cut, 4.6). This pass fixed what had drifted from the voice since. **Changed:** the page's `<title>` matches the homepage's ("Placeless: a free spy game for friends", was "Placeless — Social Deduction Game"), and a `<meta name="description">` was added for link previews from the ticket's facts. The rules page no longer says a call is required: everyone needs their own phone or laptop, on a call or around one table (PRODUCT.md supports both), and "One spy" is "One Spy". The homepage's terms say "location", not "place", and its "Who wins a round" takes the rules page's question mark. The code is "shared" by the host, not "read out" (stub hint, 404). The server's join and create errors, shown as they came ("Room not found", no full stop), now have player copy in `useRoom.js` with a way out: "There’s no room with that code. Check it with your host."; a started game says players can join between games, when the host starts a new one (`join_room` only admits a room in its lobby); a full room says it holds 15; a taken name suggests adding an initial. The invite ticket ends each with "Type a different code" (a link), replacing 4.3's one recovery for all three, which didn't fit a full or started room. The closed-room screen says when rooms close (the last player leaves, or an hour or more with nothing happening), with a curly apostrophe and "Create a new room" (was "Back to Play"). "Start a new room instead" is "Create a new room instead", so one verb names one action. PRODUCT.md → Voice lists one word per thing. **Checks:** the entry flow's 92 (4 new: a full room, the closed-room screen), the homepage's 40, the rules page's 53 and the site's 58. Every line in the audit's voice table is replaced or cut |
| 4.6 | [Site] Restyle the footer and quiet the build stamp | `Footer.jsx` | `/impeccable quieter` | **Done 2026-12-13**, with 4.1: one quiet line ("© 2026 Placeless · Inspired by Spyfall", "Source on GitHub", the stamp in 13px condensed tabular figures), no rule above it and no tagline ("Social deduction for the modern web" is gone). Keeps the Spyfall credit. Keeps `v<version> · <commit>` (releases rely on it), but small and set as a serial (condensed, tabular figures). |
| 4.7 | [Infra] Remove layout shift from the new fonts | `index.html`, `index.css` | `/fix-layout-shift` (D6) | **Done 2026-12-13**, in `src/index.css` only. **Found:** on Slow 4G with the cache off, every page jumped once, at about 3.4s, when Archivo replaced `system-ui`. `system-ui` has no condensed width, so condensed text took more room until Archivo arrived: the homepage headline went from five lines to four, and the printed fields, code boxes and buttons under it moved up. CLS on load at 375 / 1440px: home 0.092 / 0.040, Play 0.092 / 0.036, Join 0.067 / 0.036, invite 0.137 / 0.008, rules 0.011 / 0.126, 404 0.046 / 0.000 (at 375 it moved the code boxes), closed room 0.005 / 0.001. **Fix:** 40 `@font-face` rules at the top of `src/index.css` make stand-ins from fonts already on the device: Arial (Windows, macOS, iOS), then Roboto (Android). Each rule covers a band of the widths and weights in use (66%, 70%, 75% and 100%; 500 to 850). `size-adjust` scales it so the site's own copy is as wide as in Archivo, and the overrides give it Archivo's ascent and descent. Figures get their own rules (`unicode-range`) because they run wider than letters. `--font-archivo` lists the stand-ins between Archivo and `system-ui`. Nothing new is downloaded (the CSS grows by about 1 kB gzipped), and Archivo stays the only web font. **After:** 0 on every page at both widths, except 0.0003 on the homepage and Play at 375 and on the rules page at both widths: balanced and pretty-wrapped text settling by 1px. Once Archivo has loaded, the builds before and after the fix are pixel-identical on all six routes at both widths. **Decided:** no `playwright-core`, although D6 allowed it: the existing headless-Chrome scripts throttle, record and measure the same way, and ffmpeg makes the side-by-side videos. Archivo still comes from Google Fonts with `display=swap`. Self-hosting it with a preload would show it sooner; that is a decision to raise, not part of this task. **Not measured:** the game room on a cold load. Players reach it from the site with the font already loaded, and it uses the same widths and weights. **Limits:** Safari supports `size-adjust` from version 17 but may ignore the ascent and descent overrides; the text tokens' set line heights keep the lines the same height either way. A device with neither Arial nor Roboto (some Linux desktops) still sees the old jump. A new width or weight takes the nearest band's scale, which may not match, so measure it. Still to check on a real iPhone and Android phone. No shift when fonts load, on a slow connection at 375 and 1440px |
| 4.8 | [Infra] Split the bundle by route | `App.jsx` | `/impeccable optimize` | **Done 2026-12-13**, with `lib/deferred.js`, `components/room/RoomLoading.jsx` and a small plugin in `vite.config.js`. **Found:** the one 524 kB file was 37% Supabase (191 kB; auth-js alone 90 kB) and 34% react-dom. The homepage's ticket loaded the client through `useRoom`, so splitting by route alone would have left Supabase on every page. **Changed:** the game room and the client are files of their own. The site pages stay in the main file: they're where people arrive, and splitting them would add a request per arrival to save about 13 kB. `useRoom` loads the client when Create or Join is pressed, and `main.jsx` starts both downloads once a page has loaded, so a press rarely waits. `playerMessage` moved to `lib/playerMessage.js` so the site can use it without the client. Create and Join wait for the room's file before opening the room: React Router runs navigations as transitions and keeps the old page up meanwhile, so without the wait "Create a room" would come back, ready to make a second room. A file that can't be fetched (a dropped connection, or a deploy that replaced it) shows "The room couldn’t load" with Reload; on Create or Join it says "Couldn’t connect. Check your connection, then reload the page." and sends nothing. **Found while measuring:** with a plain `lazy()`, landing on a room's address (every invite link, every refresh) got 0.7 s slower than before. The room's files waited for the main one, and React holds content back up to 300 ms after a Suspense fallback shows (`FALLBACK_THROTTLE_MS`), which delayed the room's own requests. Now `index.html` asks for the room's files alongside the main file on `/room/` addresses (written in at build time), `main.jsx` renders once they've arrived, and `lazy()` gets an already-answered thenable, so the room renders in one pass. The route's fallback and the room's loading view are one component (`RoomLoading`). **Result:** main file 524 → 288 kB (150 → 90 kB gzipped); the room is 42 kB and Supabase 196 kB beside it. On Slow 4G at 375px with the CPU slowed 4×, median of 5: first paint on the homepage 2228 → 1856 ms, rules 2188 → 1800, invite ticket 2176 → 1824; a room link is ready at 2804 ms instead of 2919. **Checks:** a new 27-check script on the production build with every request faked: when each file is requested, Creating… held until the room can open, both failure paths, and the fallback pixel-identical to the room's loading view. The homepage's 40, the site's 58, the rules page's 53 and the entry flow's 92 still pass, and the site pages are pixel-identical to before. **Not done:** Supabase's unused parts (auth, storage, functions: about 115 kB) still ship with the client, because cutting them means importing its sub-packages directly. Optional, from the backlog. The game room loads separately, and the home page bundle shrinks. |

---

## Phase 5: Polish, document, release

| # | Task | Skill | Done when |
|---|---|---|---|
| 5.1 | [Design] Run the final accessibility and quality pass | `/impeccable polish`, `/impeccable audit` | **Done 2026-12-14.** **Scanned:** the six site pages (home, Play, Join, the invite ticket, the rules, the 404) and 16 room states, in night and day, at 375 and 1280px: 88 scans in headless Chrome. The room states were the lobby as host and guest; the round as a player and as the Spy, with vote requests, an error, the Locations sheet, the guess and the Leave dialog; the vote before and after voting; and five results. Each scan checked: text contrast against what's painted behind (including the hatching's darker lines and faded ancestors), input edges, focus rings, targets under 24px, accessible names (from Chrome's accessibility tree), headings, `<main>`, sideways scrolling at 320px, and a Tab walk. **Found and fixed:** (1) The cover's hint "Let go and it covers again" was 4.0:1 over the hatching's darker lines, where small text needs 4.5:1. The cover's words now sit on a patch of plain coral (5.3:1), and the hatching is as strong as before. (2) Between 600 and 979px the create form stacked and stretched the name field across the ticket (740px at 960). From 600px it's one row, as on the ticket lying down, and every form on a ticket is at most 560px wide (`EntryTicket`, `InviteTicket`). (3) Four standalone links were 17–23px tall and passed AA only by spacing: "Back to home", "Create a new room instead", "Read the full rules" and "Source on GitHub". A `::after` gives each a 33–39px tap area without moving anything. (4) `theme-color`, left over from 4.3: the phone's status bar takes the counter's colour. The no-flash script sets it, and `useTheme` keeps it in step, reading the colour from the page so it can't drift from the tokens (7 checks). (5) Three paragraphs that ended on a lone word take `text-pretty`. **After:** none of the 88 scans finds a failure. Every Tab stop shows a ring of at least 3:1, no control lacks a name, and nothing scrolls sideways at 320px. The wide homepage is pixel-identical to before. **Keyboard-only play** (new, 61 checks): a whole game with Tab, Enter, Space, Escape and typing only: create and join, the theme switch, the lobby settings, Start, Make host, holding Space to read the secret, asking for a vote and taking it back, the Spy's guess, the phone's Locations sheet, voting, closing the vote, Next round, New game and leaving. **Reduced motion**, measured on the real elements with full motion as the control: a press keeps its size, the sheet fades instead of rising, the cover fades in place instead of lifting, and the result prints at once. Keyboard actions never animate. **Detector:** Impeccable flagged the hatching (the design's signature), the Play page's display headline (the approved ticket) and Vercel's analytics script, which only Vercel serves. None changed. **Theming:** no raw hex, default palette or inline styles in `src`. **Regression:** every earlier suite still passes: the homepage's 40, the site's 58, the entry flow's 92, the rules page's 53, the Leave dialog's 23, and the room's 273 (stub 31, round 57, vote 45, lobby 49, result 39, wide 52). **Not done:** Impeccable's report upload, which would send the report to its service. Done when: WCAG AA on every pair; keyboard-only play works; reduced motion works |
| 5.2 | [Design] Re-score against the audit | `/impeccable critique`, impeccable-finish-reviewer, impeccable-motion-reviewer, `/review-animations`, `/break-ui` | **Re-audit in (2026-12-14), fixes built and committed (2026-12-15, `56ddf74`).** The maintainer ran a second audit against the production build (port 4173) and the room harness (port 5191): the "Placeless redesign audit" Claude Doc. Its scores and the 14 changes it asked for are under "The 5.2 re-audit" below, with what was done about each. Decisions D12–D15 were answered for it. **Checked:** lint and build clean; every suite passes after updating it for the intended changes (counts in Where we are); the split still holds (`index` 291 kB, `supabase` 196 kB, `GameRoom` 44 kB); the live invite was tried against `placeless-dev` with a throwaway room, which was then left. **Reviews (2026-12-19):** the motion reviewer, `/review-animations` and `/break-ui` ran, and their fixes are committed (`a520002`), with name rules in the forms and in migration `0010` (see "The 5.2 reviews" below). F13's bare board is kept. **Left:** the location stamps (Later); a re-score against the targets, if the maintainer wants one. Done when: scores meet the targets below, and the build matches the approved comps. |
| 5.3 | [Docs] Regenerate DESIGN.md from the shipped code | `/impeccable document`, impeccable-documenter, `/learn-taste` (confirm first) | **Done 2026-12-19,** with the maintainer's OK, as a refresh: the North Star, the Overview's voice, the Named Rules and the Do's and Don'ts were kept, and every token, value and component was read again from the code. **Corrected:** button, row and secret-field sizes, rem type sizes and the real fallback faces, the homepage headings (a fixed 56px). **Added, as shipped:** the stub's ink and outline buttons, Stay, the Locations filter, the roomy lobby tile and Settings row, the vote stub's states and Close the vote now, the Spy-side verdict and the outcome stamps, the theme switch, the site header and footer, the outcome board, the room's loading and failed screens; the breakpoints (360 to 1280px, and under 500px tall), long names wrapping, `print-in`, `ease` as the default timing, hover under a fine pointer only, and `press` skipping `aria-disabled`. **Removed:** the serials, the tilt and points during a round. The keyboard wording now says nothing moves (colours still change), in DESIGN.md and in the Hard Rules of CLAUDE.md and GEMINI.md, whose token tables were brought in line (the `press` exemption, `print-in`, the default `ease`, no 70% width, the timer's sizes, which stamps are mono). `.impeccable/design.json` was rewritten to match. **Not canonized, left as found:** the number setting's − and + are glyphs used as icons (DESIGN.md's Don'ts forbid them); `.tnum` in `src/index.css` and the Arial/Roboto stand-in for 700 at 70% width are unused; the direction contract (`.impeccable/surfaces/src-pages-home-jsx.md`) still describes the serials and the tilt. Original note: after the 5.2 fixes. It rewrites DESIGN.md and `.impeccable/design.json`, so ask first. Then check that the CLAUDE.md and GEMINI.md token tables still match it. From the 5.2 motion review: DESIGN.md says nothing animates on a keyboard action (Motion, and the list of what never animates), but colours still change on one; it should say nothing moves. Done when: DESIGN.md describes what shipped. |
| 5.4 | [Game] Test on real devices | — | By the maintainer, alongside 5.2, with `npm run dev -- --host` on `placeless-dev`. Done when: everything in "Owed on real devices" (Where we are) is checked, which includes the audit's untested list (reduced motion, screen reader, real touch, slow network, 15 players, a full multi-round game with the Spy guessing). |
| 5.5 | [Docs] Bring the status docs up to date | — | **Done 2026-12-19.** The requirements doc was checked against the code (the client on `redesign` and `0001`–`0010`) and rewritten section by section: the entry and invite tickets, D4 (the Locations list for everyone), away players, the five host-handover paths, the Spy leaving, the next-round minimum, secret votes, name rules, rounds and points, the real schema, grants and functions. `README.md` (F6), `docs/known-issues.md` (F7: statuses for the release, BUG-19 to BUG-22), GEMINI.md's Tech Stack and history lines (F8), the bug-fix plan's status (F9), CLAUDE.md and GEMINI.md's status sections and this plan's Where we are. Also fixed: `supabase/README.md`'s win table (it said the clock running out made the Spy win; it starts the vote) and `docs/placeless-hosting.md` (Preview can use another database; variables take effect on the next deploy). **Found while checking, logged in known-issues as BUG-20 to BUG-28, not fixed:** Next round offered with fewer than 3 players present (20), `leave_room`'s read-then-write host handover (21), `play_again` resetting players outside the end of a game (22), the lobby's − and + glyphs (23), the Leave dialog's "can't rejoin this round" (24; it's until a new game), a guess during the vote and Make host outside the lobby accepted by the server but not offered (25), name length and letters counted differently by the forms and the server (26), idle lobbies deleted with players in them (27, maybe intended), and unused CSS plus a stale design brief (28). Original scope: GEMINI.md and CLAUDE.md status sections (and GEMINI.md's history lines and Tech Stack, F8); the requirements doc (D4, the destination wording, and the rules the live game enforces: away players, host handover, the Spy leaving, the next-round minimum, secret votes); `README.md` (F6); `docs/known-issues.md` (F7: `0009`, secret votes, a fresh review date); the bug-fix plan's status line (F9); this plan's Where we are. |
| 5.6 | [Infra] Release the redesign | — | Steps: (1) Answer D10. (2) Pull `main`. (3) Mark PR #33 (`redesign` → `dev`, a draft since 2026-12-15) ready and merge it, a fast-forward. (4) On `dev`, bump the version (`npm version 1.4.0 --no-git-tag-version` if D10 stays v1.4.0) and commit. (5) `0010` is already on production (2026-12-19). The maintainer runs the `anon` select checks on production (`supabase/README.md` → Verify; after `0009`, `select * from votes` as `anon` must fail too). (6) At a quiet hour, merge the `dev` → `main` PR, watch the Vercel production deployment, and the moment it reports Ready the maintainer runs `0009` on production, then `0011`, then `0012`, then the verification queries (F4; `supabase/README.md` → Checking `0011` and Checking `0012`). This order keeps the broken window to seconds, and if the build fails, production stays on v1.2.1 with a database that matches it. Anyone with a room open at that moment must reload. (7) On production, the footer shows the new version and commit, and a 3-player round plays through. (8) Record the release in the status docs. Rollback: reverting `main` to v1.2.1 isn't enough once `0009` has run, because that client then doesn't update live. A real rollback needs a down migration, written and reviewed first (ask). Done when: the version is bumped on `dev`, `dev` → `main` is merged, and production passes step 7. |
| Later | [Design] Draw the 28 destination pictograms (D7) | `/impeccable shape` | A single-weight SVG set that reads at 24px and full screen. "Ocean Liner" (D5) went on 2026-12-23 |

### The 5.2 re-audit (2026-12-14)

The re-audit reviewed `6b5756b`. It moved the design from 4 to 6 and the product from 7 to 8,
and called the No Tell Rule the most original thing in the build. Its three blockers: nothing is
printed on the ticket (the 33 places have no visual form), the verdict can't say who won, and
two small leaks broke the No Tell Rule on the guess path.

| Dimension | First audit | Re-audit | Target |
|---|---|---|---|
| Product and flow | 7 | 8 | 8 |
| Mobile usability | 4 | 7 | 8 |
| Copy | 5 | 7 | 8 |
| Typography | 3 | 6 | 7 |
| Colour | 3 | 5 | 7 |
| Motion | 2 | 6 | 7 |
| Visual identity | 2 | 5 | 7 |

What it asked for, in its order, and what was done on 2026-12-15 (`56ddf74`):

| # | Change | Done |
|---|---|---|
| 1 | One neutral "Locked in" for everyone instead of the insider's "Only the Spy can guess" notice | Yes. After any confirm, every stub shows "YOUR GUESS", the place and "Locked in." for 4 s, in place. The notice is gone from the round. |
| 2 | Guess copy true for every role | Yes. "Lock in Beach?", "If you're the Spy, this ends the round, right or wrong.", "Lock it in", the same on phones and laptops. The secret's label reads "Your secret" for everyone. |
| 3 | Colour the verdict by side; two treatments in "Who wins" | Yes (D12). Magenta body when the Spy wins, coral when the players do; the win table stamps "Spy wins" magenta and "Players win" coral. |
| 4 | Lead the last round with the game's winner | Yes. "Last round · Spy wins", then "You win the game." (or who won, or who shares it), with the round's verdict under it. |
| 5 | Join first on phones; keep Join a room in the nav | Yes (D15). Join a room shows at every width; one name field serves both forms. |
| 6 | "Counting votes…" in the reveal's empty half; Next round below the votes | Yes. "Counting the votes…" and the leader line fill the body while votes print; Next round sits under the votes, on the stub. |
| 7 | Stay the default in the Leave dialog; no points during play; one name field | Yes. Stay is an outline button with the focus, Leave room a quiet text button; points only in the standings. |
| 8 | No tilt on anything you type into | Yes. Nothing is rotated. |
| 9 | 33 location stamps | Later (D14), with D5 and D7. |
| 10 | Live room details on the invite | Yes. Players, rounds, round length, host and who's in, from `rooms_public` and `players_public` (`useRoomPreview`); a closed room and a game in progress say so. These names were already readable by anyone with the code (BUG-16). |
| 11 | Enforce the type tokens; body at 16–17px | Yes. Body is 16px; off-scale sizes in the room and site moved onto tokens. A few named elements keep their own (DESIGN.md → Typography). Plex Mono added for data (D13), replacing `text-serial` with `text-data`. |
| 12 | Props carry information or go (serials, the rule above every field) | Partly. The serials are gone everywhere (`serial.js` deleted). The dotted rule above each printed field stays: it is the line a field is printed on, and on the invite the fields now carry live data. Revisit if the next review still reads it as decoration. |
| 13 | Use the empty space in laptop room screens | Yes. Roomier lobby tiles with names at value size, the lobby code printed once (66px), the timer in Plex Mono. |
| 14 | A touch of the ticket on the rules page and the closed room | Yes. Coral step numbers, full-colour text and a perforation on the rules page; the closed room reads "Check the code" and offers the yellow code stub. |

**Follow-ups after the self-review (2026-12-15, in the same commit).** The result ticket's line
of holes ran 11px below the seam (on the homepage's step 4 too); it now runs along the seam,
centred between the notches. The totals count up as the votes print, so the stub isn't half
empty during the count. The side is an ink stamp, and it lands with the game's one stamp
motion (180ms, from 1.18 times its size, 120ms after the verdict; none under reduced motion).
The ticket's foot no longer repeats the room and round from the room bar. The lobby head
lost its empty round line. The vote confirm says Vote (spoken as "Vote for Sam"), as the
guess says "Lock it in", so it never wraps or cuts a name short. Still open from that review:
the coral half is still mostly empty while the votes are counted.

Also done from its detailed notes: the voted stub stays yellow; disabled labels clear 3:1;
the ticket mark beside the wordmark; the homepage closes on a compact ticket; the sample round
reads as numbered steps; the secret can't be selected or machine-translated; share-card tags
and a 1200 × 630 image (`public/og.png`; a per-room image would need a server).

### The 5.2 reviews (2026-12-19)

F12's reviews ran on the work after `56ddf74`, in the room harness: the
impeccable-motion-reviewer agent on captured frames of the peek, the windows, the Locations
sheet and the verdict reveal (in `.impeccable/review/motion/`, which git ignores);
`/review-animations` on the code; and `/break-ui` with worst-case data (`?data=worst`, 366
shots, in Downloads). The motion reviewer kept the peek, the windows, the sheet, the stamp
and every reduced-motion version. Under worst-case data the No Tell Rule held (the stub is the
same size for every role: 223px on phones, 257px from 760px), and no state logged an error.

| # | Changed | Why |
|---|---|---|
| M1 | A total prints in only when its name first appears | The totals reorder as votes land, and a moved row replayed its print (seen in the tie reveal) |
| M2 | Next round and the standings are there when the verdict prints, without printing in | An entrance on a primary action; only the votes, the verdict and its stamp print in |
| M3 | Colour changes use `ease` (`--default-transition-timing-function`) | Tailwind's default curve isn't the one DESIGN.md names |
| M4 | The stub's colour transition is gone | It never ran: a phase change mounts a new stub |
| M5 | No shrink on a button marked `aria-disabled`; the lobby's Settings row presses like the rest | A disabled button shouldn't answer; the row had no press |
| M6 | Hover only under a fine pointer (`@custom-variant hover` in `index.css`) | A hover colour stuck after a tap on touch screens |
| L1 | The verdict ticket's grids hold to its width (`grid-cols-1`); headlines break a long word; names in the totals and standings take a second line | Long names pushed the grids past the ticket, and the last round's headline was clipped at 375px |
| L2 | From 760px a player's name may take two lines on the board | Two names can differ only at the end |
| L3 | The vote question and "You voted for" show the whole name, wrapping if they must | DESIGN.md: the question never cuts a name short. On a 320px phone a 20-character name makes the stub one line taller; it grows upward and its buttons stay put |
| L4 | "You lead" is decided by id; names print as typed; "1 of 1 vote was"; names are isolated (`dir="auto"`, `<bdi>`) | A player could name themselves "you"; other names were capitalised; a right-to-left name reordered its sentence |
| L5 | The room head stays one line, with a smaller timer under 360px; the secret's field is sized in rem; the players' list holds to its width (`grid-cols-1`), so a phone's row truncates | The head crowded on small phones; the field should grow with the browser's text size; a long name pushed the row's menu into its padding |
| Names | Name rules, in the forms (`useRoom.js`) and in migration `0010`: invisible characters and direction controls are dropped, spaces collapse, 2 to 20 characters, at least one letter or number, and not "You" | Worst-case names could print as nothing, look like another player's, or be "You" |
| Short screens | Under 500px tall, the stub scrolls with the page instead of docking (decided 2026-12-19) | Docked, it covered most of a phone held sideways |
| Narrow facts | Under 400px, the verdict's facts take one line each (decided 2026-12-19) | Two columns broke "Medieval Tournament" and long names mid-word |

Kept as it is: step 2's bare board on the homepage (F13). Left out: a fade on the theme switch
(optional). Moved: DESIGN.md's keyboard wording (5.3) and the drop shadow during the reveal on
real phones (5.4).

**Checked:** lint and build clean; every hover rule in the built CSS sits under the fine-pointer
query; recaptured, the tie reveal prints each total once and nothing prints after the verdict
but its stamp; every suite passes (counts in Where we are); the worst-case shots were taken
again and only the intended changes moved. Committed as `a520002`. `0010` ran on
`placeless-dev` and then production on 2026-12-19.

### The visual polish pass (2026-12-23)

Asked for by the maintainer, who approved the before and after sheets. It stays inside the
ticket look: no new colours, typefaces, dependencies or motion, and no copy changed.

| Screen | Changed | Why |
|---|---|---|
| Result | The ticket starts at the frame's left edge. The side stamp is value size on phones and, from 760px, title size in the ticket's right corner. From 1024px the standings sit beside the ticket. "Standings" is a heading, and points are 16px in the row's text colour | The ticket floated in the middle, the stamp was the size of a label, and the space beside it went unused on a laptop |
| Homepage | The locations are one wrapping block of display type with punched holes between names. The two forms sit at the foot of their halves. Each step's dotted line runs from its number to the next | The columns of small type were the flattest part of the page; Create a room and Join the room didn't line up |
| Lobby and round | "In the lobby" and "Room K7RD" are headings in display type. Phone rows, text and buttons share a 20px edge. Lobby tiles are narrower on tablets | The head read as a caption; rows and text started at different edges; tablets left tall empty tiles |
| Header and footer | They use the page's own edges at every width | The wordmark didn't line up with the ticket |
| 404 | From 980px the heading is display size, with the code stub beside it | It kept a phone's narrow column on a laptop |
| Type | Display and headline line-height 0.96 (they were 0.92 and 0.9). The timer and the lobby's code keep 0.9 | Lines nearly touched where one ended in a descender |

**Checked:** lint and build clean; every suite passes with the counts in Where we are; the
accessibility scan (night and day, 375 and 1280px) has no failures; nothing moves while the
votes print and the verdict lands, at four widths and with 15 long names; no sideways scroll
from 320 to 1920px. Not yet seen on a real phone (5.4).

### Score targets for 5.2 (the audit's scores; the targets are this plan's)

| Dimension | Audit score | Target | Moved mainly by |
|---|---|---|---|
| Product and flow | 7 | 8 | 3.6, 4.3, D4 |
| Mobile usability | 4 | 8 | Phase 1, 3.3, 3.4 |
| Copy | 5 | 8 | 1.13, 4.5, 3.7 |
| Typography | 3 | 7 | 2.3 |
| Colour | 3 | 7 | 2.4, 3.7 |
| Motion | 2 | 7 | 1.12, 3.3, 3.5, 3.6 |
| Visual identity | 2 | 7 | D1, 2.2, 2.7, 4.2 |

---

## Not doing, from the audit

- **"Which question gave the spy away" on results.** It's a new feature that needs input
  and storage. Out of scope.
- **Flap tiles that flip as you type the code.** Motion on typing slows people down (see
  `/remove-animations`). The code tiles stay static.
- **A separate "rematch" button.** The host already gets "New Game" on the final standings.
  It's restyled in 3.7.
- **Distinguishing "not found" from "closed".** The client can't tell them apart (see
  above), so 1.8 rewords the message instead.
