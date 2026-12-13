# Design Audit Redesign Plan

**Status:** Phase 1 built on `fix/audit-game-night` (2026-12-13), not yet committed or
released. D2a is answered. D1–D3 still block Phases 2–4.

**Source:** the "Placeless design audit" Claude Doc
(https://claude.ai/artifact/1ddKCBnWnLs2ozY9L83wSQ). Read it with the Claude Docs
connector; the artifacts tool can't open it.

**Goal:** Fix what the audit found, in the order it asks for. First the game-night bugs,
then one organising idea ("Departures"), then rebuild every surface around it. The audit
scores the product 7/10 and the design 4/10. The design scores are low for three reasons:
- the look is borrowed from Stripe;
- the three key moments (reveal, vote, verdict) are plain text cards;
- effects were added without anyone checking them, such as a gradient that never renders.

**Shape of the work:**
- **Phase 1:** fixes that survive any redesign. They ship on today's look as v1.3.0.
- **Phase 2:** the direction and the design system (PRODUCT.md, DESIGN.md, tokens, fonts).
- **Phases 3–4:** the game screens, then the marketing and rules pages. One `redesign`
  branch; they ship together.
- **Phase 5:** polish, re-score against the audit, document, release.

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
| Merge "Cruise Ship" and "Ocean Liner" | The list lives in both [locations.js](../../../src/data/locations.js) and [0003_functions.sql:17-19](../../../supabase/migrations/0003_functions.sql#L17-L19), and they must match. | Needs a migration: D5. |

Also found: [App.css](../../../src/App.css) (184 lines) is imported nowhere (Task 1.15).

---

## The Hard Rules the audit conflicts with

The audit's direction breaks six rules in `CLAUDE.md` / `GEMINI.md` and most of
`DESIGN.md`. The rules win until you change them. Impeccable's own guidance agrees that a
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
| D1 | Adopt "Departures" as the organising idea? (Terminal, boarding passes, split-flap boards, wayfinding pictograms. Theme the visuals, not the words: no airline puns.) | **Yes, after Task 2.2.** Prototype the reveal screen and the hero first, then commit. | Phases 2–4 |
| D2 | Replace the Hard Rules and DESIGN.md as in the table above | **Yes.** Rewrite them in Task 2.6. | Phases 2–4 |
| D2a | Drop only the gradient-mesh rule now, so Phase 1 can delete the blobs | **Answered: yes** (2026-12-13). Rule removed from CLAUDE.md, GEMINI.md and DESIGN.md. | Task 1.12 |
| D3 | Make votes secret on the server: a migration that hides who voted for whom until the vote closes and exposes only "N have voted" | **Yes, in Phase 3.** The one-by-one vote reveal is built on the same data anyway. Needs your sign-off, because it changes RLS. | Task 3.6 |
| D4 | Show the full destination list to every player during a round (as Spyfall does), so the spy can study it without it being a tell | **Yes.** Static data; no server change. Update the Rules page and the requirements doc. | Task 3.4 |
| D5 | Replace "Ocean Liner" (too close to "Cruise Ship") with a distinct destination | **Yes, but later**, with the pictograms. It needs a migration plus a matching client list. | Phase 5 |
| D6 | Add `playwright-core` as a dev dependency so `/fix-layout-shift` can run | **Yes, once the new fonts are in.** Dev-only. | Task 4.7 |
| D7 | Pictograms for the 33 destinations: our own SVG set, or a licensed one? | **Our own, after launch.** Ship destinations as display type first. The 1974 DOT symbols are public domain but cover few of our destinations. | Phase 5 |
| D8 | Make dark the default theme (today it follows the system setting) | **Yes.** The audit rates dark as the better theme, and games are played in dim rooms. | Task 2.4 |
| D9 | Release shape | Phase 1 alone as **v1.3.0**. Phases 2–4 on one `redesign` branch with Vercel preview URLs, released together as **v1.4.0**, or 2.0.0 if you want to mark it. A half-redesigned site would look broken. | Releases |

---

## Ground rules

- One branch per phase, off `dev`. PR into `dev`, then `dev` → `main` with a version bump
  (see CLAUDE.md, Releases). Commit and push only when asked.
- Until D2 lands, the current Hard Rules and DESIGN.md decide. Skills advise.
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

## Phase 1: Game-night fixes (current look, ships as v1.3.0)

Only behaviour and states that will survive the redesign. Restyling the purple look is
wasted work (Impeccable: "never split the difference into polish on the discarded look").
Task titles follow the Linear format, so they can be copied over as tickets.

| # | Task | Priority | Files | Skill | Done when |
|---|---|---|---|---|---|
| 1.1 | [Game] Hide live vote counts until the vote closes | Urgent | `Voting.jsx`, `PlayerList.jsx` | `/emil-design-eng` | No per-player count renders while voting. Only "2 of 3 voted" shows. |
| 1.2 | [Game] Mark the chosen suspect and label your own row | Urgent | `Voting.jsx`, `PlayerList.jsx` | `/emil-design-eng` | After voting, the accused row is clearly selected. Your row says "You" in text, not the selection style. |
| 1.3 | [Game] Hide host management during rounds | Urgent | `Playing.jsx`, `PlayerList.jsx`, `Lobby.jsx` | `/emil-design-eng` | No "Make host" outside the lobby. In the lobby it sits in a row menu. |
| 1.4 | [Game] Keep vote-request markers beside player names | Urgent | `PlayerList.jsx` | `/break-ui` | At 375px with 15 players and 20-character names, no name collapses to an initial and no badge overlaps it |
| 1.5 | [Game] Give buttons a real disabled state with a stated reason | Urgent | `Button.jsx`, `Lobby.jsx` | `/emil-design-eng` | Disabled buttons look disabled, don't animate, and show the reason as text above |
| 1.6 | [Game] Confirm before leaving mid-round | High | `GameRoom.jsx` | `/impeccable clarify` | Leave asks for confirmation during `playing` and `voting`, and explains that a spy who leaves loses the round |
| 1.7 | [Game] Share tied ranks and pluralise points | High | `Results.jsx`, `PlayerList.jsx` | `/impeccable clarify` | Equal scores share a rank; "1 pt" / "2 pts" |
| 1.8 | [Site] Add a not-found page with a code entry | High | `App.jsx`, new `pages/NotFound.jsx`, `GameRoom.jsx` | `/impeccable harden` | Unknown URLs show the nav, a message and a code field. The closed-room text reads "doesn't exist or has closed". |
| 1.9 | [Site] Replace buttons nested in links with styled links | High | `Button.jsx`, `Home.jsx`, `Navbar.jsx`, `GameRoom.jsx` | `/impeccable audit` | No `<button>` inside `<a>`; one tab stop per action |
| 1.10 | [Site] Show field errors on the Play and Join forms | Medium | `PlayHub.jsx`, `JoinRoom.jsx`, `useRoom.js` | `/impeccable harden` | Visible labels; errors sit next to their field; an empty submit says why |
| 1.11 | [Site] Remember the player's name between visits | Medium | `lib/player.js`, `PlayHub.jsx`, `JoinRoom.jsx` | — | The name field is prefilled from `localStorage` |
| 1.12 | [Site] Delete the hidden gradient mesh and the load-in animations | High | delete `GradientMesh.jsx`; `Home.jsx`, `PlayHub.jsx`, `JoinRoom.jsx`, `GameRoom.jsx`, `Navbar.jsx` | `/remove-animations`, `/animation-performance` | Headline and buttons are visible on first paint; no animated blobs. **Needs D2a.** |
| 1.13 | [Site] Correct the stats labels and the "Identify" step | Medium | `Home.jsx` | `/impeccable clarify` | "3–15 minute rounds", "33 locations", and non-spies told they see a location, not a role |
| 1.14 | [Site] Raise purple text contrast on dark backgrounds | Low | room components | `/impeccable audit` | Only if Phase 4 is more than about three weeks away. Otherwise the new palette replaces it. |
| 1.15 | [Infra] Delete the unused `App.css` | Low | `src/App.css` | — | File gone; build unchanged |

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

---

## Phase 2: Direction and design system (no game-logic changes)

| # | Task | Skill | Done when |
|---|---|---|---|
| 2.1 | [Docs] Capture product context in PRODUCT.md | `/impeccable init` | PRODUCT.md names the audience (friends on a video call, phone first) and the mode per surface: room = Operate, home = Persuade, rules = Read. The voice is the rules page's. |
| 2.2 | [Design] Prototype the reveal screen and the hero in the Departures world | `/impeccable shape`, `/impeccable generate` or `/prototype` | You've picked one variant of each from 2–3 real ones. D1 is answered. |
| 2.3 | [Design system] Choose and load the display and mono typefaces | `/impeccable typeset` | One display face (e.g. Archivo at an expanded width) and one mono (e.g. JetBrains Mono or IBM Plex Mono) load in `index.html`, alongside Inter in 2 weights. Only the weights used are loaded. A six-size scale is defined. |
| 2.4 | [Design system] Replace the colour tokens with ink, paper, amber and magenta | `/impeccable colorize` | New `@theme` tokens in `index.css`. Every text pair ≥ 4.5:1 in both themes. Dark is the default (D8). |
| 2.5 | [Design system] Define shape, spacing and motion tokens | `/animate` | 2–4px corners. Motion tokens for flap, peek and final call, each with a reduced-motion fallback. |
| 2.6 | [Docs] Rewrite DESIGN.md, the CLAUDE.md Hard Rules and token table, and GEMINI.md | Impeccable new-work | The rules in "Hard Rules the audit conflicts with" are replaced; nothing still mentions Stripe or Sohne |
| 2.7 | [Design] Design the flap-tile wordmark and favicon | `/impeccable shape` | New `src/assets/logo.svg` and `public/logo.svg`: a word of tiles with one tile blank |

Note: Departure Mono, the audit's "more character" option, isn't on Google Fonts. Using it
means self-hosting it under `public/` with its OFL licence file.

---

## Phase 3: Game screens: the three moments (Operate mode)

| # | Task | Files | Skill | Done when |
|---|---|---|---|---|
| 3.1 | [Game] Rebuild the room top bar as a status strip | `GameRoom.jsx` → new `components/room/RoomBar.jsx` | `/impeccable layout` | Shows the code, round, timer and connection state. Leave sits apart from them. |
| 3.2 | [Game] Redesign the lobby as a check-in board | `Lobby.jsx` | `/impeccable new-work`, `/choreograph` | Code in mono tiles; "Share invite" is the primary action; players appear as they join; host settings in one collapsible row |
| 3.3 | [Game] Build the boarding-pass reveal with press-and-hold to peek | `RoleCard.jsx` | `/gestures`, `/interrupt-ui`, `/apple-design` | Hidden by default. Hold (touch, mouse or keyboard) to show; release to hide. Can be interrupted mid-slide. The spy's pass has a magenta redaction bar. Instant under reduced motion. A screen reader doesn't announce the secret unprompted. |
| 3.4 | [Game] Lay out the round with a fixed action bar and a shared destination grid | `Playing.jsx` | `/mobile-native`, `/impeccable layout` | "Call a vote" (and "Guess destination" for the spy) are in a bar clear of the safe area. Everyone can open the grid (D4). The spy's guess is the same grid, interactive, with fixed-height cells. |
| 3.5 | [Game] Add the final-call timer state | `Timer.jsx` | `/animate` | Turns amber with a gentle pulse for the last 30 seconds; no pulse under reduced motion |
| 3.6 | [Game] Build pick-then-confirm voting with a one-by-one reveal | `Voting.jsx`, `Results.jsx`, `useGameRoom.js`, migration `0009` (D3) | `/choreograph`, `/interrupt-ui` | During voting only the number voted is readable, by the UI and by the API. At close, votes flip in about 400ms apart. |
| 3.7 | [Game] Redesign results as a full-bleed verdict screen | `Results.jsx` | `/impeccable bolder`, `/impeccable clarify` | Full screen in the winning side's colour. The verdict is the headline, the spy's name second. Personalised ("You were caught"). Standings set in mono. |
| 3.8 | [Game] Use the extra width on laptops | room components | `/impeccable adapt` | Optional. At ≥1024px the destination list sits beside the players. |

**Verify:** `/review-animations` and the impeccable-motion-reviewer agent on every new
motion. `/break-ui` again. `/impeccable critique` per screen. A live game with 3+ players
on real phones.

---

## Phase 4: Marketing and reading pages

| # | Task | Files | Skill | Done when |
|---|---|---|---|---|
| 4.1 | [Site] Replace the floating glass nav with a thin text header | `Navbar.jsx` | `/impeccable distill` | Wordmark left; Rules and theme toggle inline at every width; no blur, no pill, no hamburger |
| 4.2 | [Site] Rebuild the homepage around joining and a sample round | `Home.jsx`; delete `FeatureCard.jsx` | `/impeccable new-work` (Persuade), `/choreograph`, taste-skill review | Split hero with a departures board where one row is redacted, and the join row under the headline. Below: a facts line, "A round in thirty seconds", the destination grid, a rules summary and the footer. The board is the only motion on the page. |
| 4.3 | [Site] Merge Play and Join into one entry form | `PlayHub.jsx`, `JoinRoom.jsx`, new `components/CodeInput.jsx` | `/mobile-native`, `/impeccable harden` | One remembered name field, then "Start a room" or a four-box code input. Code boxes auto-advance and accept paste, with no animation on typing. `/play` and `/play/join?code=` both still work. |
| 4.4 | [Site] Reset the Rules page as a reference document | `HowToPlay.jsx` | `/impeccable layout`, `typeset` (Read) | Numbered sections with hanging numerals, bold key rules, edge cases as margin notes. "Who wins a round?" set as a board. Copy unchanged except for D4. |
| 4.5 | [Site] Rewrite the marketing copy in the rules page's voice | all marketing pages | `/impeccable clarify` | Every line in the audit's voice table is replaced or cut |
| 4.6 | [Site] Restyle the footer and quiet the build stamp | `Footer.jsx` | `/impeccable quieter` | Keeps the Spyfall credit. Keeps `v<version> · <commit>` (releases rely on it), but small and set in mono. |
| 4.7 | [Infra] Remove layout shift from the new fonts | `index.html`, `index.css` | `/fix-layout-shift` (D6) | No shift when fonts load, on a slow connection at 375 and 1440px |
| 4.8 | [Infra] Split the bundle by route | `App.jsx` | `/impeccable optimize` | Optional, from the backlog. The game room loads separately, and the home page bundle shrinks. |

---

## Phase 5: Polish, document, release

| # | Task | Skill | Done when |
|---|---|---|---|
| 5.1 | [Design] Run the final accessibility and quality pass | `/impeccable polish`, `/impeccable audit` | WCAG AA on every pair; keyboard-only play works; reduced motion works |
| 5.2 | [Design] Re-score against the audit | `/impeccable critique`, impeccable-finish-reviewer | Scores meet the targets below, and the build matches the approved comps |
| 5.3 | [Docs] Regenerate DESIGN.md from the shipped code | `/impeccable document`, impeccable-documenter, `/learn-taste` (confirm first) | DESIGN.md describes what shipped |
| 5.4 | [Game] Test on real devices | — | The audit's untested list: reduced motion, screen reader, real touch, slow network, 15 players, a full multi-round game with the spy guessing |
| 5.5 | [Docs] Bring the status docs up to date | — | GEMINI.md and CLAUDE.md status sections, the requirements doc (D4 and the destination wording), known-issues |
| 5.6 | [Infra] Release the redesign | — | Version bumped on `dev`, then `dev` → `main` |
| Later | [Design] Draw the 33 destination pictograms (D7) and replace "Ocean Liner" (D5) | `/impeccable shape` | A single-weight SVG set that reads at 24px and full screen; a migration and a client list that match |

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
