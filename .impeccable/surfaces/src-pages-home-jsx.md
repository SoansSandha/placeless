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
  - The stub carries its own Your name field, kept in step with the body's; one name for both paths.
  - Invite links (Task 4.3) open a join-only version of the same ticket: coral body reads
    "Join room K7RD", only Your name and Join the room, plus "Start a new room instead".
  - "A round in thirty seconds" uses the real game pieces in still sample data, four steps; the
    first piece, the stub, can really be held to read "Beach". Pieces 2–4 are inert.
  - The stub's hint reads "four letters or numbers" because room codes include digits.
  - Below the ticket: the terms line, the sample round, the 33 locations, who wins a round with a
    second Create a room, then the footer. Nothing moves on load.

## Direction contract

- THESIS: Placeless is a ticket: everyone holds admission to the same secret place, except one.
  The page is working stationery (printed fields, perforations, serials, a tear-off stub), refusing
  the purple party-game default and the SaaS landing.
- OWN-WORLD: night-blue counter #17204a; coral ticket stock #ff6b4a and yellow stub #ffc83d printed
  in navy ink; white only inside inputs. Perforation holes and edge notches divide regions, never
  hairlines. Printed fields: small-caps label over a condensed value. Serial numerals. Archivo from
  66% width display to normal body. 4px corners, one soft shadow under the ticket. Colour by job;
  lit means live; one module.
- STORY: a host reads that everyone but one player knows the place, sees free, 3–15, on a call or at
  one table, types a name and creates a room; a friend with a code uses the stub. In the round,
  each player holds their ticket to read the location; the Spy's ticket reads Spy.
- FIRST VIEWPORT: desktop, one 1248x640 ticket at -1.2deg on the counter. Body 900 wide: serial top
  right, 94px condensed headline on three lines, a four-field row (Location: Secret, Players: 3–15, Price: Free, Where: On a call or at one table),
  name input plus Create a room at the bottom left. Perforated stub: Got a code?, four code boxes,
  Join the room. Terms line under the ticket. Phone: the ticket turns vertical, stub below a
  horizontal perforation.
- FORM: ticket stubs and wristbands, position 7 of the re-roll 1 ranked list; seed:d915d861ff88107e.
- FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
