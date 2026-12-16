---
name: Placeless
description: Ticket stubs on a counter, by night or by day. Everyone holds admission to the same secret place, except one.
colors:
  coral: "#ff6b4a"
  coral-hatch: "#e5543a"
  yellow: "#ffc83d"
  magenta: "#f96bee"
  ink: "#17204a"
  ink-hover: "#26306a"
  ink-on-stock: "#3a1f2a"
  quiet-on-ink: "#a9b1e0"
  white: "#ffffff"
  placeholder: "#5b6488"
  counter: "#17204a"
  on-counter: "#ffffff"
  row: "#222c5e"
  row-hover: "#2b3670"
  row-away: "#1b2453"
  perforation: "#2e3a75"
  quiet: "#a9b1e0"
  outline-quiet: "#4a5596"
  vote-print: "#ffc83d"
  coral-print: "#ff6b4a"
  focus: "#ffc83d"
  disabled-fill: "#222c5e"
  disabled-text: "#7a83b8"
  backdrop: "rgba(6, 10, 30, 0.72)"
  counter-day: "#d7ddf3"
  on-counter-day: "#17204a"
  row-day: "#f2f4fc"
  row-hover-day: "#e8ecfa"
  row-away-day: "#e4e8f7"
  perforation-day: "#a9b3dc"
  quiet-day: "#47528c"
  outline-quiet-day: "#66719f"
  vote-print-day: "#17204a"
  coral-print-day: "#a82f17"
  focus-day: "#17204a"
  input-edge-day: "#17204a"
  disabled-fill-day: "#c9d0ec"
  disabled-text-day: "#5f6896"
  backdrop-day: "rgba(23, 32, 74, 0.45)"
typography:
  display:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "clamp(46px, 6.6vw, 96px)"
    fontWeight: 850
    lineHeight: 0.92
    letterSpacing: "-0.01em"
    fontVariation: "'wdth' 66"
  headline:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "56px"
    fontWeight: 850
    lineHeight: 0.9
    letterSpacing: "0em"
    fontVariation: "'wdth' 66"
  title:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "36px"
    fontWeight: 850
    lineHeight: 1
    letterSpacing: "0em"
    fontVariation: "'wdth' 66"
  value:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "26px"
    fontWeight: 800
    lineHeight: 1.05
    letterSpacing: "0em"
    fontVariation: "'wdth' 75"
  body-lg:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 650
    lineHeight: 1.3
    letterSpacing: "0em"
  body:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 500
    lineHeight: 1.45
    letterSpacing: "0em"
  small:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 600
    lineHeight: 1.45
    letterSpacing: "0em"
  label:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "0.14em"
  data:
    fontFamily: "IBM Plex Mono, ui-monospace, monospace"
    fontSize: "13px"
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: "0em"
rounded:
  control: "4px"
  ticket: "10px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
  2xl: "48px"
components:
  button-ink:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.white}"
    typography: "{typography.body-lg}"
    rounded: "{rounded.control}"
    height: "58px"
    padding: "0 30px"
  button-ink-hover:
    backgroundColor: "{colors.ink-hover}"
  button-vote:
    textColor: "{colors.vote-print}"
    typography: "{typography.body-lg}"
    rounded: "{rounded.control}"
    height: "54px"
    padding: "0 28px"
  button-vote-asked:
    backgroundColor: "{colors.yellow}"
    textColor: "{colors.ink}"
  button-quiet:
    textColor: "{colors.on-counter}"
    typography: "{typography.body-lg}"
    rounded: "{rounded.control}"
    height: "54px"
    padding: "0 22px"
  button-disabled:
    backgroundColor: "{colors.disabled-fill}"
    textColor: "{colors.disabled-text}"
  input:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    height: "58px"
    padding: "0 16px"
  code-box:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    width: "56px"
    height: "66px"
  player-row:
    backgroundColor: "{colors.row}"
    textColor: "{colors.on-counter}"
    typography: "{typography.body-lg}"
    rounded: "{rounded.control}"
    height: "52px"
    padding: "0 16px"
  player-row-lit:
    backgroundColor: "{colors.yellow}"
    textColor: "{colors.ink}"
  player-row-away:
    backgroundColor: "{colors.row-away}"
    textColor: "{colors.quiet}"
  player-tile:
    backgroundColor: "{colors.row}"
    textColor: "{colors.on-counter}"
    rounded: "{rounded.control}"
    height: "78px"
    padding: "13px 14px 12px"
  notice:
    backgroundColor: "{colors.row}"
    textColor: "{colors.on-counter}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "12px 16px"
  stub:
    backgroundColor: "{colors.coral}"
    textColor: "{colors.ink}"
    rounded: "{rounded.ticket}"
    padding: "30px 20px 16px"
  secret-field:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.white}"
    typography: "{typography.headline}"
    rounded: "{rounded.control}"
    height: "124px"
  place-option:
    backgroundColor: "{colors.row}"
    textColor: "{colors.on-counter}"
    rounded: "{rounded.control}"
    height: "48px"
    padding: "6px 12px"
  place-option-picked:
    backgroundColor: "{colors.coral}"
    textColor: "{colors.ink}"
  ticket:
    backgroundColor: "{colors.coral}"
    textColor: "{colors.ink}"
    rounded: "{rounded.ticket}"
  ticket-stub:
    backgroundColor: "{colors.yellow}"
    textColor: "{colors.ink}"
    rounded: "{rounded.ticket}"
---

<!-- Written on 2026-12-13 as a seed from the two prototypes the user approved in Task 2.2 of
docs/superpowers/plans/2026-12-13-design-audit-redesign.md (the homepage ticket and the round
screen), and finished the same day for Phase 3. The tokens match src/index.css (Tasks
2.3–2.5). The lobby, the vote, the verdict ticket, the room bar's connection state, notices,
the row menu and the number setting are derived from the system and have not been
prototyped; the user accepted them, and the No Tell Rule's two changes to the round
prototype, on 2026-12-13. Re-run /impeccable document once Phases 3–4 are built, to capture the shipped
components. The direction contract is in .impeccable/surfaces/src-pages-home-jsx.md.
Edited by hand on 2026-12-15 for the 5.2 re-audit fixes: magenta for the Spy's side after a
round, IBM Plex Mono for data, no tilt and no serials, one name field on the homepage, the
neutral "Locked in", the live invite and the Leave dialog's Stay. Task 5.3 regenerates the
whole file from the code. -->

# Design System: Placeless

## Overview

**Creative North Star: "The Night Ticket Counter"**

Placeless is a ticket. Every player holds admission to the same secret place, except the Spy,
whose ticket names no place at all. The interface is working stationery on a night-blue
counter: coral and yellow ticket stock printed in navy ink, with printed fields, perforations,
edge notches and a stub you tear along the dotted line. It is a real object
that a host hands round a call or a table, not a party-game skin and not a SaaS landing page.

The world is designed for dim rooms and phones held close: a dark counter, high-contrast
stock, big printed figures for the things people glance at (the timer, the secret, the
room code). Secrets are covered until the player presses and holds, so a neighbour's glance
reads nothing. Your ticket stays in the same place through the whole game: it holds the room
code in the lobby, your secret in the round, your vote, and finally the verdict.

There are two lightings. By night the counter is navy; by day it is the same blue with the
lights on, for bright rooms and classroom projectors. The game follows the device's light or
dark setting until the player picks one, and then keeps that pick. The tickets never change
between them: only the counter, the rows on it, and what is printed straight onto it. A
phone's status bar takes the counter's colour in either lighting (`theme-color`).

The look is themed; the words are not. Copy speaks the rules page's plain voice and never
leans on ticket puns.

**Key Characteristics:**
- One counter and two ticket stocks (coral, yellow), all printed in navy ink.
- Two lightings, one set of tickets: the counter changes between night and day, the paper doesn't.
- Colour by job: in the game room, yellow is the vote and coral is you and your secret.
  After a round, the verdict is coloured by side: coral when the players win, magenta when
  the Spy does.
- Lit means live: what is active now is lit in colour; idle and away things go flat and pale.
- No tells: the Spy's screen looks exactly like everyone else's, open or covered.
- Perforations and notches divide regions. There are no hairline rules.
- Two voices: Archivo for words, stretched from 66% width for display to normal width for
  reading; IBM Plex Mono for data only (codes, the timer, totals, points).
- Small, square-ish corners (4px) on everything you press or read; 10px on a whole ticket.
- One soft shadow, under the ticket. Everything else is flat.
- Motion only where something changes: a press, a peek, a sheet, the reveal. Nothing animates
  in on load, and nothing loops.

## Colors

A cool counter and two saturated paper stocks, with navy ink doing all the printing. The
counter has a night and a day value; the paper has one.

### Primary (ticket stock: the same in both themes)
- **Coral ticket stock** (#ff6b4a): the ticket body on the homepage; in the room, your stub
  (the room code, your secret, your outcome), the place the Spy picked to guess, and the body
  of the verdict ticket. Coral means *yours*.
- **Coral hatch** (#e5543a): only the diagonal hatching on the cover that hides a secret.

### Secondary (ticket stock: the same in both themes)
- **Yellow stub** (#ffc83d): the homepage's tear-off stub; in the room, everything about the
  vote: the players asking for one (lit rows), the vote button while your request stands, the
  vote status, your pick in a vote, your stub after you've voted, and the verdict ticket's
  stub, which holds the votes. Also text selection.

### The Spy's stock (the same in both themes; after a round only)
- **Magenta stock** (#f96bee): the Spy's side, on public screens after a round. The verdict
  ticket's body turns magenta when the Spy wins (coral when the players do), and the homepage
  and rules page print "Spy wins" on a magenta stamp beside a coral "Players win". Nothing is
  magenta during a round, on any screen (the No Tell Rule).

### Neutral: the paper's inks (the same in both themes)
- **Navy ink** (#17204a): text and borders printed on coral, yellow, magenta or white, and the fill of
  the secret's field.
- **Ink hover** (#26306a): an ink button under a fine pointer.
- **Ink on stock** (#3a1f2a): secondary text printed on coral, yellow or magenta (labels, the
  name at a stub's foot).
- **Quiet on ink** (#a9b1e0): the hint line inside the navy secret field.
- **White** (#ffffff): the fill of text inputs and code boxes, and the secret printed on the
  navy field. The only other white surface is the chosen half of the theme switch by night.
- **Placeholder** (#5b6488): placeholder text inside a white input.

### Neutral: the counter

| Role | By night | By day |
|---|---|---|
| Counter: the ground of every page and sheet | #17204a | #d7ddf3 |
| Text printed on the counter | white #ffffff | navy ink #17204a |
| Row: resting player rows, tiles, options, notices | #222c5e | #f2f4fc |
| Row hover (fine pointers only) | #2b3670 | #e8ecfa |
| Row away: an away player, flat and pale | #1b2453 | #e4e8f7 |
| Perforation holes drawn on the counter | #2e3a75 | #a9b3dc |
| Quiet text (round, rules, tags, points) | #a9b1e0 | #47528c |
| Outline quiet: a quiet button's border | #4a5596 | #66719f |
| The vote, printed on the counter (vote button at rest, vote status) | yellow #ffc83d | navy ink #17204a, status on a yellow label |
| Coral printed on the counter (the timer's last 30 seconds) | coral #ff6b4a | deep coral #a82f17 |
| Focus ring | yellow #ffc83d | navy ink #17204a |
| A text input on the counter | no border | 3px navy ink border |
| Disabled button | #222c5e fill, #7a83b8 label | #c9d0ec fill, #5f6896 label |
| Backdrop behind a sheet | rgba(6, 10, 30, 0.72) | rgba(23, 32, 74, 0.45) |

### Named Rules

**The Same Ticket Rule.** Lights change the counter, never the paper. Coral and yellow stock,
the navy secret field, white inputs and everything printed on them look identical by night
and by day.

**The Colour by Job Rule.** In the game room each colour carries one job. Yellow is the vote.
Coral is you and your secret. The one exception is the timer, which turns coral in its last
30 seconds. Once a round's verdict prints, colour says who won: coral for the players,
magenta for the Spy.

**The Lit Means Live Rule.** Colour marks what is happening now. A vote request is lit yellow
until the vote starts; an away player's row goes flat and pale; a disabled button goes flat.
Nothing stays lit once it stops being live. By day this is why the vote button rests in ink
and only turns yellow once you've asked.

**The No Tell Rule.** Outside the words inside the covered field, nothing on the Spy's screen
differs from anyone else's: no colour, no extra button, no label, no layout. The Spy's secret
is printed in the same white, at the same size range, as a location; the way to guess is the
same Locations list everyone has (behind the same button on a phone or tablet, open beside the
players on a laptop). A glance at any screen, covered or open, gives no role away.

**The Daylight Ink Rule.** Yellow and coral stock can't be read as text or as a border on the
day counter (1.2:1 and 2.2:1). By day, yellow appears only as a fill, and coral printed on the
counter switches to deep coral.

**The Printed Ink Rule.** Text on coral, yellow, magenta or white is navy ink or ink on stock, never
white and never grey.

Every text pair passes 4.5:1. By night: white on counter 15.6, white on row 13.2, quiet on
counter 7.5, quiet on row 6.3, yellow on counter 10.1, coral on counter 5.6. By day: ink on
counter 11.6, ink on row 14.3, quiet on counter 5.4, quiet on row 6.7, deep coral on counter
5.0. Both: ink on coral 5.6, ink on stock on coral 5.3, ink on yellow 10.1, ink on stock on
yellow 9.6, ink on magenta 6.2, ink on stock on magenta 5.9, ink on white 15.6, white on ink
15.6, quiet on ink 7.5, placeholder on white 5.8. Quiet button borders clear 3:1 (4.0 by
night, 3.5 by day). Disabled labels are exempt from 4.5:1 but still clear 3:1 on their fill
(3.6 by night, 3.5 by day), so the reason beside them isn't the only readable thing.

## Typography

**Two voices, each with one job.** **Archivo** (Google Fonts, variable; loaded at width
62–100% and weight 400–900) sets the words. Its width axis does the work of a display face:
condensed (66–75%) for display and printed values; normal width (100%) for everything people
read in sentences. **IBM Plex Mono** (Google Fonts, 500 and 700) sets data only: room codes,
the timer, vote totals, points and ranks, the homepage's step numbers and the build stamp. Information looks printed; talk looks spoken. While the fonts
load, stand-ins made from faces already on the device hold their place, so nothing moves when
they arrive: Arial or Roboto scaled to Archivo's widths, and Courier New (or Menlo, Droid
Sans Mono or Liberation Mono) set to Plex Mono's line height. system-ui and ui-monospace are
the last resorts.

### Hierarchy
- **Display** (850, 46–96px fluid, line-height 0.92, -0.01em, 66% width): the homepage
  headline only.
- **Headline** (850, 44–84px, line-height 0.88–0.95, 66% width): the secret ("Beach",
  "You're the Spy"), the stub's heading, the verdict, and on the last round the game's result.
  The homepage's section headings use it from 40px on phones to 64px. The timer and the
  lobby's room code are this size in Plex Mono 700 (the code 66px from 760px).
- **Title** (850, 30–36px, line-height 1, 66% width): sheet headings, the "Lock in Beach?" and
  "Vote for Sam?" lines, the leader line while votes print, the round's verdict under a last
  round's result. Code boxes are this size in Plex Mono 700.
- **Value** (800, 26px, line-height 1.05, 75% width): printed field values, the cover's "Hold
  to read", a number setting's value. The homepage's list of the 33 places is body large at
  700 and 75% width.
- **Body large** (650, 18px): player names, status lines in the room from 760px, the rules
  page's text, inputs on a ticket; button labels at 800. The lead under a homepage section
  heading is body large at 500, in quiet text.
- **Body** (500, 16px, line-height 1.45, measure ≤ 62ch): status lines, notices, paragraphs.
- **Small** (600, 13px): the rule under a control, tags beside a name, hints, field errors,
  the name at a stub's foot.
- **Label** (700, 12px, 0.14em, uppercase): the label of a printed field ("YOUR SECRET").
- **Data** (IBM Plex Mono 500, 13px): points and ranks in the standings, the homepage's step
  numbers, the build stamp. Bigger data (the timer, codes,
  vote totals) takes a display size in Plex Mono 700.

These nine sizes are the scale. A few named elements keep sizes of their own: the wordmark
(18–26px), the header links (14–16px) and the theme switch (13–14px), the secret in its field
(44–66px), the timer on wide screens (84px) and the lobby's code (66px from 760px). Anything
else uses the nine.

### Named Rules

**The Printed Field Rule.** A fact on a ticket is a small uppercase label over a condensed
value, never a sentence.

**The Data Voice Rule.** Plex Mono prints data and nothing else: codes, the timer, totals,
points, ranks and stamps. Names, places, labels and sentences stay in Archivo.

**The Tabular Numerals Rule.** Every number that changes or lines up (timer, points, codes,
vote counts) keeps one width per figure, so nothing shifts as it counts. Plex Mono's figures
already do; a changing number set in Archivo uses tabular figures.

## Layout

Phone first. One column up to 480px wide; the content runs top to bottom in the order things
happen (status, then the players, then what you can do, then your ticket).

- **Spacing:** an 8px unit. Rows and tiles sit 6–8px apart; groups 16–24px apart; sections
  32–48px apart. Page edges are 16–20px on phones and 28–40px on wide screens.
- **Breakpoints:** 600px (the theme switch moves from the footer into the header; a form on a
  ticket goes to one row), 760px (the game room becomes
  a board beside a side column; sheets become windows), 980px (the homepage ticket lies down),
  1024px (the round opens the Locations list beside the players), 1100px (the side column
  widens).
- **Game room frame:** every phase (lobby, round, vote, result) keeps the same frame: the room
  bar at the top, the players in the middle, and your stub. Only what the stub holds changes.
- **Game room, phone (< 760px):** one column, max 480px, the coral stub docked at the bottom
  of the screen above the safe area.
- **Game room, wide (≥ 760px):** two columns, max 1240px. The players become a board of tiles
  (`repeat(auto-fill, minmax(176px, 1fr))`) beside a sticky side column holding your stub
  (290px; 340px from 1100px). The lobby's tiles are roomier, for a laptop on a call: at least
  112px tall, names at value size over two lines, `minmax(208px, 1fr)`. The lobby prints the
  room code once, on your stub; the room bar reads "In the lobby".
- **The round on a laptop (≥ 1024px):** three columns under the room's head, still max 1240px.
  Who on the left: the vote status, Ask for a vote (full width) and the players as a column of
  52px rows. Where in the middle (1.6 times as wide): the Locations list, open, its heading
  level with the vote status, then a line, the filter and the 33 places in three columns
  running down in alphabetical order. You on the right: your stub. There is no Locations button
  at this width. The other phases keep the two-column board.
- **The result:** the stub grows into the verdict ticket and moves to the top of the column,
  above the standings: full width on phones; from 760px, centred, max 900px wide, upright.
- **Homepage:** one ticket, max 1248px, lying flat on the counter with its stub to the
  right. At ≤ 980px it stands upright with the stub below a horizontal perforation. The body
  creates a room and the stub joins one. One Your name field, on the body beside Create a
  room, serves both: the stub says "You'll join as Priya." (or "Fill in "Your name" first."),
  and Enter in the name joins only once a whole code is typed, so it never creates a room by
  mistake. From 600px each form is at most 560px wide, and Create a room sits beside the name
  field in one row. Below the ticket, in the same 1248px column and 88–152px apart: the terms line in
  quiet small text; "A round in thirty seconds", four steps (one column, two from 760px, four
  from 1100px), each a heading, a line and a real game piece in made-up sample data, at most
  320px wide (only the first, the stub, can be used: hold it to read "Beach"), each under a
  "Step 1"–"Step 4" stamp in Plex Mono, and from 1100px all four on one row joined by a
  perforation; the 33
  locations in columns (two, then three from 600px, four from 980px, five from 1100px); who
  wins a round as rows, then the ticket again, compact ("One code gets everyone in.", no
  printed fields), so a reader at the bottom can start or join without scrolling back, and a
  link to the rules.
- **Play and Join:** the same ticket on its own, in the homepage's place. Join without a code
  starts with the cursor in the first code box and the whole stub on screen. An invite link
  opens the invite ticket: the body reads "Join room K7RD" (the code in Plex Mono, printed only
  there) over the room's live details as printed fields (Players "2 in", Rounds, Round length,
  Host), with only Your name and Join the room; the stub lists who's in, the host and away
  players tagged. A room that isn't open says so, with Type a different code instead of the
  form; a room mid-game says you can join when the host starts a new one. If the room can't be
  read, the general printed fields stand in and the stub prints the code. "Create a new room
  instead" is a link under the ticket. Moving between tickets keeps the name already typed.
- **Not found and a closed room:** the headline and a line on the counter, then a lone yellow
  stub (10px corners, notches left and right) with the code boxes and Go to the room, which
  opens the room's own address. A closed room reads "Check the code", says rooms close when
  their last player leaves or after an hour or more with nothing happening, and adds Create a
  new room under the stub.
- **Rules page:** a reference document on the counter, max 1248px. The six steps share one
  left edge; each step's number (condensed, coral printed on the counter, 40–72px) hangs in
  its own column to the left, and on phones sits beside its heading. The text is body large in
  the counter's full text colour, and the key rule in each step is extra bold, so the bold
  alone reads as the rules. Edge cases are margin
  notes, a printed label then the case in quiet body text: from 1100px in a third column
  beside the rule they qualify, below that under it. Lines stay within 45–75 characters.
  A perforation tears the steps from "Who wins a round?", which is the homepage's outcome
  board, then the scoring line and its notes, then a quiet Start a game.
- **Touch targets:** 48px minimum; primary buttons are 54–58px tall.
- **Sheets:** on phones a sheet rises from the bottom to 92% of the screen height; from 760px
  it is a centred window (max 860 × 740px). Its height is fixed, so filtering never makes it
  jump.
- **Confirms:** "Leave this round?" rises from the bottom like a sheet, but only as tall as
  its words, full width up to 480px; from 760px it is a centred window, max 460px. Stay is the
  safe choice and looks it: a 3px outline in the counter's text colour, full width at the
  bottom on phones, at least 160px wide and last in the row from 760px. It has the focus.
  Leave room is a quiet underlined text button, above Stay on phones and before it on wide
  screens. Escape or a tap outside also stays. Opened from the keyboard, it appears without
  moving.

## Elevation & Depth

Flat. The counter, rows, tiles and controls carry no shadow. A ticket is the only thing that
lifts off the counter, with one soft shadow under it.

**Shadow Vocabulary:**
- **Ticket on the counter** (`drop-shadow(0 22px 34px rgba(4, 8, 30, 0.5))`): the homepage
  ticket and the verdict ticket. `drop-shadow` follows the notches; `box-shadow` would not.
- **Stub beside the board** (`drop-shadow(0 18px 28px rgba(4, 8, 30, 0.45))`): the stub in the
  wide game room.
- **Docked stub** (`0 -10px 24px rgba(4, 8, 30, 0.35)`): the phone stub, lifting the list that
  scrolls under it.
- **Backdrop** (`rgba(6, 10, 30, 0.72)`): behind a sheet.
- **By day** the same shadows use the ink's hue at lower strength: ticket
  `drop-shadow(0 22px 34px rgba(23, 32, 74, 0.26))`, stub beside the board
  `drop-shadow(0 18px 28px rgba(23, 32, 74, 0.22))`, docked stub
  `0 -10px 24px rgba(23, 32, 74, 0.16)`, backdrop `rgba(23, 32, 74, 0.45)`.

**The One Shadow Rule.** Only paper casts a shadow, and only one. No glows, no coloured
halos, no hard offset shadows. A menu or a notice on the counter is flat.

## Shapes

- **Corners:** 4px on everything you press or read (buttons, inputs, rows, tiles, options, code
  boxes, notices, menus, the secret's field). 10px on the outside of a whole ticket, stub or
  sheet; a stub docked to the screen edge rounds only its top corners.
- **Perforations:** a row of punched holes (radial-gradient circles, 3–4.5px radius at a
  14–22px pitch, spaced to whole holes) in the colour of whatever is behind the paper. They
  divide a ticket from its stub, the vote bar from the board, a sheet's list from its bar.
  Between a ticket and its stub the holes run along the seam, centred between the notches.
- **Notches:** half-circles cut from the edge of a ticket where a perforation meets it (10–22px
  radius), masked out of the paper so the counter shows through.
- **Dotted rules:** inside a ticket, a printed field, a line of a list (who's in, the votes)
  or the step after the votes may sit under a 3px dotted ink rule.
- **Borders:** 3px solid when a border means something (an outline button, an input on stock,
  the secret's field, a menu's edge). No 1px hairlines.
- **Tilt:** none. Nothing is rotated: people type on level paper.

**The No Hairline Rule.** Regions are divided by perforations, notches or a change of paper,
never by a thin line.

## Components

### Buttons
Square-cornered (4px), 54–58px tall, label in body-large at 800. Pressing scales to 0.97
(140ms ease-out); a keyboard press doesn't move it. There is no filled button printed straight
on the counter: a primary action sits on paper (a stub or a ticket) as an ink button, and the
counter carries outline buttons only.
- **Ink** (on coral or yellow stock): ink fill, white label; ink hover under a fine pointer.
  Create a room and Join the room on the homepage; Share invite and Start the round on the
  lobby stub; every confirm (Lock it in, Vote); Next round on the verdict ticket's stub.
- **Ink outline** (on stock): 3px ink border, ink label, no fill. The second action on a stub
  ("Not yet", Share invite once Start is ready).
- **Vote** (on the counter): by night a 3px yellow border and yellow label; by day a 3px ink
  border and ink label. While your vote request stands it fills yellow with an ink label
  (the border stays ink by day) and reads "Cancel your vote request".
- **Quiet** (on the counter): 3px outline-quiet border, label in the counter's text colour.
  Locations, Not yet, Reload.
- **Stay** (on the counter, the Leave confirm only): 3px border and label in the counter's
  text colour, so the safe choice is the one that looks like a button. Leave room beside it
  is a quiet underlined text button.
- **Disabled:** the theme's disabled fill and label, no press scale, the reason stated as text
  next to it ("Needs 3 players to start · 2 here").

### Inputs
White fill, navy ink text, 4px corners, 48–58px tall, body-large text. On stock they carry a 3px
ink border; on the counter, none by night and a 3px ink border by day (white on the day
counter is too close to tell apart). Placeholder in placeholder colour. The code entry is four
56 × 66px boxes in Plex Mono 700 at title size that advance on each character and accept a
pasted code or invite link (`/room/K7RD` or `?code=K7RD`).
- **Errors:** the message sits under the field in small text at 700, in the colour of the
  surface's text (ink on stock, the counter's text colour on the counter), and says what to do
  ("Names are 2 to 20 characters."). The field is linked to it and marked invalid. Errors are
  never coral: coral is you.

### Notices
Flat statements on the counter for errors, lost connections and waiting: a row-fill block (4px
corners, 12px 16px padding), body text in the counter's text colour. The first sentence is
bold and says what happened ("Couldn't reach the room."); the next says what happens now or
what to do, with at most one quiet button (Reload). Errors are announced as alerts; waiting
states ("Waiting for Priya to start the round") are polite status updates. No colour, no
icon: the words carry it.

### Player rows and tiles
- **Row** (phone, and the round on a laptop): 52px tall, row fill: name (body large), tags
  (small, quiet). No points during play: they're in the standings after each round.
- **Tile** (wide): 78px tall, name on top, tags below. In the lobby, at least 112px tall with
  the name at value size.
- **Lit:** a player asking for a vote turns yellow with ink text. **Away:** row-away fill,
  quiet text. **You:** tagged "You" in text, never by colour. **Host:** tagged "Host".
- **Joining** (lobby): a new player's row appears in place with no entrance animation; the
  status line counts them ("4 here · up to 15").
- **Picking** (vote): every other player's row is a button. Picking one fills it yellow with
  ink text and tags it "Your pick"; your own row isn't a button. Nobody's row shows whether
  they have voted.

### Row menu
The host's actions for a player ("Make host"). A flat panel on the counter: row fill, 3px
outline-quiet border, 4px corners, no shadow, options 48px tall in body large. It opens under
the row's menu button and closes on Escape, on a pick, or on a tap outside. On phones it can
be a short sheet.

### Room bar
The top of every game-room screen.
- **First line:** the wordmark left (condensed 75%, 800, 18px), Leave right (quiet, underlined
  on hover). Leave sits apart from everything else so it isn't pressed by mistake.
- **Head:** in the lobby "IN THE LOBBY" alone (the code is on your stub, and there's no round
  yet); in play the room ("ROOM
  K7RD", 16–18px, 700, uppercase) with the round under it in quiet small text ("Round 2 of
  3"); the timer on the right.
- **Timer:** Plex Mono 700 numerals (56px on phones, 84px wide), with a small uppercase
  "LEFT" under them. In the last 30 seconds the numerals turn coral printed on the counter
  (200ms colour change). It doesn't pulse, shake or count louder. Screen readers hear "30
  seconds left" once.
- **Connection:** shown only when it fails. The round line gains "· Reconnecting…" at once; if
  the connection hasn't come back after 10 seconds, a notice under the room bar says so and
  offers Reload.

### Vote status
The line above the players. In the round: "Sam wants a vote · 1 of 2 needed"; while a vote is
open: "3 of 5 have voted". By night, yellow text; by day, ink text on a yellow label that fits
the text (4px corners, 3px 8px padding). With nothing live it is quiet text and unlabelled
("No one has asked for a vote yet").

### Number setting
The host's round length (3–15 minutes) and rounds (1–10). A printed value (value style,
tabular, "8 min") between two 48px quiet buttons marked − and + (named "Fewer minutes" and
"More minutes" for screen readers), each disabled at its limit. The
settings sit in one row the host can open; other players see the values as plain text.

### Theme switch
Two printed choices, Dark and Light, in a 3px outline-quiet frame (4px corners); the current
one is filled in the counter's text colour with the counter colour as its label. 38px tall
(34px on phones). Until the player picks, the device's setting decides, and the page follows it
if it changes. The choice is saved and applied before first paint. It sits in the site
header from 600px and in the footer below that; two copies on one page stay in step. Keyboard focus rings the
whole frame and underlines the focused word, since a ring round one half would cut into the
other.

### Site header
On the marketing and reading pages: the ticket mark (26px) and the wordmark left (condensed
75%, 800, 26px), then How to play, Join a room and the theme switch inline (16px, 550;
underlined on hover). No bar, no blur, no pill, no menu button. The current page's link stays
underlined. Join a room shows at every width, since joining is what most people on a phone
came to do. Under 600px the theme switch moves to the footer to make room. Under 375px the
mark goes, and under 360px the page edges (16px), the wordmark (22px) and the gaps tighten so
it all still fits on one line.

### Printed fields
A fact on paper: a label (12px, 700, 0.14em, uppercase, ink on stock) over a value (value
style, ink), under a 3px dotted ink rule with 10px between rule and label. They sit in a row of
three or four on a ticket ("PLAYERS 3–15", "PRICE Free") and one per line on a stub.

### Signature: the stub and its cover
A coral stub with a perforated top edge holds the one secret on the screen: a printed field
("YOUR SECRET") over a navy field, hidden by a hatched coral cover with a perforated lower
edge. The cover's words, "Hold to read" and the hint "Let go and it covers again", sit on a
patch of plain coral: over the hatching's darker lines the small hint would fall below 4.5:1. Press and hold lifts the cover (`translateY(-104%)`, 220ms ease-out after a 90ms hold
delay); letting go drops it (160ms). Letting go mid-lift reverses from where it is. Keyboard:
Space or Enter held. Screen readers: a click shows it for four seconds and announces it. It
closes when the page is hidden. Reduced motion swaps the lift for a 120ms fade. While covered,
the secret is hidden from screen readers and can't be focused, selected or machine-translated.
The foot carries the player's name.

The Spy's stub is the same stub: the label reads "YOUR SECRET" for everyone, which is true for
the Spy too, and the field holds "You're the Spy" in the same white headline with the hint
"Listen for the location in their questions." in quiet on ink.

### Signature: the stub through the game
The stub is your ticket. It stays docked in the same place (bottom on phones, beside the board
from 760px) and only its contents change:

| Phase | The stub holds | Its colour |
|---|---|---|
| Lobby | A printed field with the room code (Plex Mono 700, headline size, 66px from 760px; the only place the lobby prints it), Share invite, and for the host Start the round (disabled with its reason until 3 players are here); others read "Waiting for Priya to start" | Coral |
| Round | Your covered secret; on a laptop, your guess to confirm once you pick a place; after any confirm, "Locked in." for four seconds | Coral |
| Vote | Your pick, then confirm ("Vote for Sam?"); after voting, "You voted for Sam" as a printed field | Yellow throughout: the vote is yellow |
| Result | Grows into the verdict ticket | Coral body (magenta when the Spy wins), yellow stub |

### Signature: pick, then confirm
A consequential choice (the Spy's guess, the vote) is two steps. Picking an option fills it;
the bottom bar then turns into a stub that names the choice with Not yet and the confirm
button. Nothing is sent until the confirm.
- **The guess:** everyone opens the same Locations sheet from the same quiet button, and at
  rest it looks the same for everyone (the No Tell Rule). Picking a place does the same for
  every player: it fills coral, and the bar turns into a coral stub ("Lock in Beach?", "If
  you're the Spy, this ends the round, right or wrong.") with Not yet and Lock it in. The words
  are true whoever reads them. Confirming does the same for every player too: the sheet closes
  and your stub shows "YOUR GUESS", the place, and "Locked in." in a dotted box, in place, for
  four seconds. Only the Spy's confirm sends a guess, which ends the round for everyone; anyone
  else's sends nothing, and nothing on the screen says which happened. A filter above the list
  narrows it; Enter picks the first match and moves focus to the confirm. On a laptop the list
  is open beside the players, and the confirm is your own stub, as in the vote: it reads "YOUR
  GUESS" with Not yet and Lock it in, at the covered stub's height, and Not yet hands focus
  back to the place.
- **The vote:** the players' board is the list. Picking a player fills their row yellow, and
  the bar turns into a yellow stub ("Vote for Sam?", "You can't change it after.") with Not
  yet and Vote. The question names the pick, so the button just says Vote and never wraps or
  cuts a name short; screen readers hear "Vote for Sam".

### Signature: the verdict ticket
The result is printed on a ticket, the biggest paper in the game, and its body is coloured by
side: coral when the players win, magenta when the Spy does. Above the headline the side is
stamped in ink: "PLAYERS WIN" or "SPY WINS" in a 3px ink box. The headline is the verdict, written for the player
reading it ("You caught the Spy.", "You got away with it."), then the Spy's name, then printed
fields: THE SPY, THE LOCATION and, if the Spy guessed, THE GUESS ("Beach · Right"). On the
last round "LAST ROUND" is printed beside the stamp, and the headline is the game's result
("You win the game.", "Priya wins the game.", "Priya and Sam share the win."), with the round's
verdict under it at title size. The perforated yellow stub holds the vote: one line per voter
("Priya voted for Sam") and the totals in Plex Mono. Under a dotted rule after the votes, the
host's Next round (or New game) is an ink button; everyone else reads "Waiting for Priya to
start the next round". The foot carries only your name: the room and round are in the room
bar above. The standings follow under the ticket as player rows, ranks and points in Plex
Mono.

**The reveal:** the votes print one at a time, 400ms apart (all of them within 4 seconds in a
big room), each fading in over 150ms with a 4px rise. Meanwhile the body reads "COUNTING THE
VOTES…" over the leader ("Sam leads with 2 votes", "Priya and Sam have 1 vote each"), and the
totals count up beside the votes, so the wait reads as suspense, not a stall. The full list of
totals is laid out unseen underneath, so the stub never grows. Then the verdict prints in the
same place and the body takes its side's colour (200ms), and 120ms later the side's stamp
lands: from 1.18 times its size and transparent, in 180ms ease-out, with no rotation and no
overshoot. It's the game's one stamp motion. Nothing else moves. Under reduced motion everything appears
at once. Screen readers hear the verdict once, after the votes.

### Motion vocabulary
- **ease-out** `cubic-bezier(0.23, 1, 0.32, 1)`: presses (140ms), the peek (220/160ms),
  windows opening (200ms, from scale 0.97 and transparent).
- **ease-drawer** `cubic-bezier(0.32, 0.72, 0, 1)`: a sheet rising on a phone (320ms).
- **ease** 150–200ms: colour changes (lit, armed, picked, low time, the verdict's side).
- **The reveal:** 150ms fades, 400ms apart, once per result.
- **The stamp:** the verdict's side lands 120ms after the verdict prints, 180ms ease-out from
  scale 1.18 and transparent. Once per result, and used nowhere else.
- Every motion has a reduced-motion version: a short fade or nothing. Nothing loops, and
  nothing animates on a keyboard action.

## Do's and Don'ts

### Do:
- **Do** keep every secret (the location, the Spy's role) covered until the player presses and
  holds.
- **Do** make the Spy's screen identical to everyone else's outside the words in the field.
- **Do** give each colour its job: yellow for the vote, coral for you and your secret.
- **Do** put primary actions on paper as ink buttons; keep the counter to outline buttons.
- **Do** divide regions with perforations and notches (radial-gradient holes in the colour
  behind the paper).
- **Do** set facts as printed fields: a 12px uppercase label over a condensed value.
- **Do** print data (codes, the timer, totals, points, ranks) in IBM Plex Mono, and words in
  Archivo.
- **Do** make every message true for whoever reads it, Spy or not.
- **Do** make consequential actions pick-then-confirm.
- **Do** use 4px corners on controls and 10px on a whole ticket or sheet.
- **Do** show the focus ring (3px, 3px offset) in yellow on the night counter and in ink on the
  day counter and on stock.
- **Do** say what went wrong and what to do next in words, on a flat notice.
- **Do** keep the tickets identical by night and by day; only the counter changes.

### Don't:
- **Don't** use pill buttons, large rounded cards, or any radius above 10px.
- **Don't** use purple, gradients, gradient meshes, glass or blur as decoration.
- **Don't** load any face but Archivo and IBM Plex Mono, or set words in Plex Mono.
- **Don't** show magenta before a round's verdict prints; it's the Spy's side, on public
  screens only.
- **Don't** print props that say nothing (serial numbers, a constant stamp); a ticket's marks
  carry information or go.
- **Don't** use springs or bounce on UI, entrance animations on pages or primary actions,
  looping animations (no pulsing timer), or any animation on a keyboard-triggered action.
- **Don't** draw hairline dividers, coloured halos or hard offset shadows.
- **Don't** fill a surface with white except a text input, a code box, or the chosen half of
  the theme switch by night.
- **Don't** print the Spy's secret in its own colour, or show the Spy a button no one else has.
- **Don't** colour an error coral or yellow; those colours have jobs.
- **Don't** use yellow or coral stock as text or a border on the day counter; use ink, a yellow
  fill, or deep coral.
- **Don't** write ticket puns ("Admit one", "boarding", "your ticket to…"); the look is
  themed, the words are plain.
- **Don't** use emoji or Unicode glyphs as icons, or cartoon illustration.
- **Don't** rotate anything; nobody types on a slant.
