# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

**Primary: friend groups.** Three to fifteen people who already know each other, playing a
casual game night. Most join on their phones. One of them creates the room and shares the
code; the rest join from the link or by typing the code.

**Secondary: classrooms and clubs.** A group leader (a teacher, a youth-group or society
organiser) runs a session for a group. Confirmed as an audience; how those sessions run in
practice (who hosts, room size, devices) is not yet known.

The job, for everyone: get the group into a round fast, keep each player's secret safe, and
make every moment of the round clear enough that nobody has to ask "did it work?" out loud.

## Product Purpose

Placeless is a free, browser-based social deduction game inspired by Spyfall. Each round,
one player is secretly the Spy and everyone else is shown the same secret location. Players
question each other out loud; the Spy tries to work out the location, and everyone else
tries to expose the Spy.

It exists so a group can play Spyfall-style rounds with nothing to install, no account and
no cost.

**Success:** a group finishes a game night and picks Placeless again next time. Player
counts, sign-ups and reach are not the measure.

## Positioning

- **Nothing between the group and the first round.** No account, no install, no payment.
  The host shares a four-letter code (or an invite link that fills it in); everyone types a
  name and is in.
- **The rules are enforced by the server, not trusted to the browser.** Roles are assigned
  in the database, which the browser can't read directly; each player is sent only their
  own role. Votes, timers, the vote threshold, away players and host handover are all
  decided server-side, so every phone shows the same game.
- **Free for good.** No ads and no paid features, ever. The code is public under the MIT
  licence.

## Operating Context

Two settings, both supported:

- **Remote, on a call.** The group is on a voice or video call (the app has no voice or
  chat of its own and never will). Phones are the main device; some players are on a laptop
  that is also running the call.
- **In person, in one room.** Each player uses their own phone. Anyone nearby can glance at
  a screen, so a player's secret must not be readable at a glance.

In both, play happens in short sessions of 1 to 10 rounds, often in a dim room, with the
conversation happening off-screen. Players look at the app at a few key moments: joining,
seeing their secret, calling or casting a vote, and the result.

## Capabilities and Constraints

What the live game enforces (`supabase/migrations/0001`–`0008`; the rules page mirrors it):

- 3 to 15 players per room; at least 3 players who aren't away to start or continue.
- The host sets round length (3 to 15 minutes) and number of rounds (1 to 10).
- 28 locations, one picked at random each round. The list exists in both
  `src/data/locations.js` and the database and must match.
- One Spy per round, re-drawn each round. The Spy may guess the location until a vote
  starts; a guess ends the round, right or wrong.
- Anyone can call a vote, and take it back. The vote starts when at least half the players
  here call for one, or when the clock runs out.
- Everyone votes for one other player; no self-votes, no changed votes. The vote closes when
  everyone has voted, after 5 minutes, or when the host skips to the reveal.
- Players away for over 90 seconds aren't counted; after a vote has been open 30 seconds it
  stops waiting for them. If the Spy leaves mid-round, the players win.
- Points carry across rounds; tied players share the win. A new game resets scores.
- The host can hand over host; if the host leaves or is away, host passes automatically.
- Names are 2 to 20 characters and unique within a room. Codes are 4 characters.

Technical constraints:

- Web only; no native app. Must be fully usable at 375px wide. Target under 2 seconds to
  interactive.
- No accounts. Identity is an anonymous ID in the browser plus a display name; no other
  personal data is collected.
- Supabase with the public anon key only. Every database, RLS or schema change is a
  migration the maintainer applies by hand, on production (there is no staging).
- No new npm dependency without the maintainer's approval.

Out of scope: accounts, in-app voice (never), custom locations, spectators, game history,
multiple spies, paid features or ads (never). In-app text chat might come later.

Terminology: **Spy**, **location**, **room**, **code**, **host**, **round**, **vote**.
"Location" stays: "destination" belonged to the Departures look, which decision D1 in
`docs/superpowers/plans/2026-12-13-design-audit-redesign.md` turned down.

Open:
- Votes can currently be read by any client while a vote is open. Hiding them is decision
  D3 in the same plan.
- The production check that an anonymous client can't read roles (`supabase/README.md`)
  hasn't been run yet. The realtime half passed in a live game on 2026-12-13.

## Brand Commitments

- **Name:** Placeless.
- **Credit:** "Inspired by Spyfall" stays wherever the brand appears in full (today, the
  footer).
- **Voice:** the rules page's (`src/pages/HowToPlay.jsx`): plain, exact, a little dry. It
  states the edge cases ("a guess ends the round, right or wrong"; "tied players share the
  win") instead of selling. All other copy, marketing included, is written in this voice.
  One word per thing: a **room** with a **code**, the **host**, **the Spy** (capital S), the
  **location** (not "place"), **create** a room (not "start"), **join** one. A code is
  **shared** by the host and **typed** by players. Errors say what happened, then what to do.
- **Free for good:** never ads, never paid features.
- The visual identity is the Ticket stubs look in DESIGN.md (chosen 2026-12-13). The logo is
  redrawn in Task 2.7 of the redesign plan.

## Evidence on Hand

- The rules copy: `src/pages/HowToPlay.jsx`.
- The design audit (2026-12-13), a Claude Doc. Its findings and the plan built from them:
  `docs/superpowers/plans/2026-12-13-design-audit-redesign.md`.
- The requirements doc: `docs/placeless-requirements.md` (last updated 2026-09-16; the
  live rules above supersede it where they differ).
- The live game at https://placeless.vercel.app and the public repo at
  https://github.com/SoansSandha/placeless.
- Vercel Web Analytics is installed; its data has not been reviewed.

Do not fabricate: there are no testimonials, reviews, press, player counts or ratings.

## Product Principles

1. **Seconds to the first round.** Every step between "let's play" and a running round is a
   cost paid while friends wait on a call. Remove steps before adding features.
2. **A secret is safe on the server and on the screen.** Nothing another player can read,
   from the network or over a shoulder, may give a role away.
3. **Nobody should have to ask "did it work?"** Every action shows its result, every
   disabled control says why, and every waiting state says what it is waiting for.
4. **What the app says is what the server does.** Rules, counts and messages match the
   enforced logic exactly; when one changes, the other changes with it.
5. **Spend the effort where groups remember it.** The reveal, the vote and the verdict
   are what players talk about afterwards, and what brings a group back.

## Accessibility & Inclusion

- Target: WCAG 2.2 AA, including 4.5:1 contrast for all text in both themes (set in the
  redesign plan).
- Readable on a phone in a dim room; usable one-handed at 375px.
- Respect reduced-motion settings: every animation has a still equivalent.
- Classrooms are an audience, so the game must work with a keyboard and a screen reader,
  and copy stays plain enough for younger players.
