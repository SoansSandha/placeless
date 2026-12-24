---
version: 1
slug: "src-pages-home-jsx"
primary_target: "src/pages/Home.jsx"
related_targets: ["src/components/EntryTicket.jsx","src/components/SampleRound.jsx","src/components/CodeInput.jsx","src/components/room/RoleCard.jsx","src/components/room/Playing.jsx"]
---

# Surface brief: Placeless home + round reveal (replacement world)

- Scope: replacement visual world for the whole app, first surfaces the homepage hero
  (`src/pages/Home.jsx`, Persuade) and the round reveal (`src/components/room/RoleCard.jsx`
  inside `Playing.jsx`, Operate). Task 2.2 of docs/superpowers/plans/2026-12-13-design-audit-redesign.md.
- Audience: friend groups on a call or round one table, phone in hand; hosts land on the homepage.
- Job: hosts create a room (primary); joining with a code is the smaller path. In the round, each
  player peeks at their secret by press and hold, safe from a neighbour's glance.
- Must not feel: corporate/SaaS, gimmicky (puns, props, fake drama), childish.
- Constraints: prototypes only until D2 replaces the Hard Rules; no new dependencies; claims only
  from PRODUCT.md.
- Round screen layout (chosen 2026-12-13): Stub at the bottom. Timer and room at the top, the player
  list with vote requests lit yellow, Ask for a vote, and a coral stub docked at the bottom holding
  the covered location (press and hold to read). Surface round, position 3 of 5; seed:8d46d4e27caa2ad6.
- Decided: D2 (Ticket stubs adopted, DESIGN.md rewritten), D8 (night and day follow the device
  until the player picks one).
- Homepage build (Task 4.2, 2026-12-13), answers confirmed by the user:
  - One Your name field, in the ticket's body, serves both paths. (4.2 built a second one on
    the stub, kept in step; the 5.2 re-audit removed it on 2026-12-15.)
  - Invite links (Task 4.3) open a join-only version of the same ticket: coral body reads
    "Join room K7RD", only Your name and Join the room, plus "Start a new room instead".
  - "A round in thirty seconds" uses the real game pieces in still sample data, four steps; the
    first piece, the stub, can really be held to read "Beach". Pieces 2–4 are inert.
  - The stub's hint reads "four letters or numbers" because room codes include digits.
  - Below the ticket: the terms line, the sample round, the 33 locations, who wins a round with a
    second Create a room, then the footer. Nothing moves on load.
  - Since 2026-12-23 the 33 locations are one wrapping block of display type with punched holes
    between names, and on a laptop both forms sit at the foot of their half of the ticket.

## Direction contract

- THESIS: Placeless is a ticket: everyone holds admission to the same secret place, except one.
  The page is working stationery (printed fields, perforations, a tear-off stub), refusing
  the purple party-game default and the SaaS landing.
- OWN-WORLD: night-blue counter #17204a; coral ticket stock #ff6b4a and yellow stub #ffc83d printed
  in navy ink; white only inside inputs. Perforation holes and edge notches divide regions, never
  hairlines. Printed fields: small-caps label over a condensed value. Archivo from
  66% width display to normal body, and IBM Plex Mono for data (codes, the timer, totals,
  points). 4px corners, one soft shadow under the ticket. Colour by job;
  lit means live; one module.
- STORY: a host reads that everyone but one player knows the place, sees free, 3–15, on a call or at
  one table, types a name and creates a room; a friend with a code uses the stub. In the round,
  each player holds their ticket to read the location; the Spy's ticket reads Spy.
- FIRST VIEWPORT: desktop, one 1248px ticket, level on the counter. Body 900 wide:
  94px condensed headline on three lines, a four-field row (Location: Secret, Players: 3–15, Price: Free, Where: On a call or at one table),
  name input plus Create a room at the bottom left. Perforated stub: Got a code?, four code boxes,
  Join the room. Terms line under the ticket. Phone: the ticket turns vertical, stub below a
  horizontal perforation.
- CHANGED SINCE (5.2 re-audit, 2026-12-15): the first contract had serial numbers and a -1.2deg
  tilt. Both went: a mark has to say something true, and people type on level paper. DESIGN.md is
  the record of the system as built.
- FORM: ticket stubs and wristbands, position 7 of the re-roll 1 ranked list; seed:d915d861ff88107e.
- FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
