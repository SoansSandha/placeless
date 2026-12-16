import { Link } from 'react-router-dom';
import { SitePage } from '../components/SitePage';
import { OutcomeBoard } from '../components/OutcomeBoard';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

// A key rule inside a paragraph: bold, so skimming the bold alone gives the rules.
function Key({ children }) {
  return <b className="font-extrabold">{children}</b>;
}

// An edge case, set in the margin beside the rule it qualifies (under it on narrower
// screens): a printed label, then the case.
function Note({ label, children }) {
  return (
    <p className="text-body text-quiet text-pretty">
      <span className="mb-1.5 block text-label uppercase text-on-counter">{label}</span>
      {children}
    </p>
  );
}

// Every rule on this page mirrors what the game enforces in the database functions
// (supabase/migrations/, mainly 0003 and 0008). Change both together.
const STEPS = [
  {
    title: 'Set up the game',
    body: (
      <>
        The host creates a room and shares the code. Once <Key>at least 3 players</Key> have joined (a room holds
        up to 15), the host picks how long each round lasts (3 to 15 minutes) and how many rounds to play (1 to
        10), then starts the game.
      </>
    ),
  },
  {
    title: 'Everyone gets a secret',
    body: (
      <>
        Each round, <Key>one player is secretly made the Spy</Key>. Everyone else is shown{' '}
        <Key>the same secret location</Key>. The Spy is not. The clock starts straight away.
      </>
    ),
  },
  {
    title: 'Ask questions, give answers',
    body: (
      <>
        <Key>Take turns asking each other questions about the location</Key>, out loud. Be specific enough to
        prove you belong, but not so specific that you hand the Spy the answer.
      </>
    ),
  },
  {
    title: 'The Spy can guess',
    body: (
      <>
        The Spy does not know the location and is trying to work it out from the conversation.{' '}
        <Key>Until a vote starts</Key>, the Spy can pick a place from the list of locations and confirm it as a
        guess. <Key>A guess ends the round, right or wrong.</Key>
      </>
    ),
    notes: [
      {
        label: 'Locations',
        text: 'Every player can see the list of all the locations: the Locations button opens it, and on a laptop it is already open beside the players. Looking at it gives nothing away.',
      },
    ],
  },
  {
    title: 'Ask for a vote',
    body: (
      <>
        Anyone can ask for a vote, and take it back if they change their mind. The vote starts once{' '}
        <Key>at least half the players</Key> have asked for one. <Key>If the clock runs out first, the vote starts
        anyway.</Key>
      </>
    ),
    notes: [
      {
        label: 'Away players',
        text: 'Anyone who has been away from the game for over 90 seconds, for example because they closed the tab, isn’t counted.',
      },
    ],
  },
  {
    title: 'Vote for the Spy',
    body: (
      <>
        Everyone, the Spy included, votes for one other player: pick them, then confirm.{' '}
        <Key>You can’t vote for yourself, and you can’t change your vote once it’s in.</Key> The vote closes when
        everyone has voted, after 5 minutes, or when the host chooses “Close the vote now”.
      </>
    ),
    notes: [
      {
        label: 'Away players',
        text: 'Once the vote has been open for 30 seconds, it stops waiting for anyone who’s away.',
      },
    ],
  },
];

// The rules are read, not skimmed past, so they print in the counter's full text colour;
// only the margin notes step back to quiet.
const BODY = 'max-w-[62ch] text-body-lg font-medium text-on-counter text-pretty';

// One grid for the page, so every line of text shares one left edge and the step numbers
// hang in the gutter to its left. From 1100px a third column holds the margin notes; below
// that each note sits under its rule. On phones the number sits beside its heading and the
// text runs the full width under both.
const PAGE_GRID =
  'grid grid-cols-[2.75rem_minmax(0,1fr)] gap-x-3 min-[760px]:grid-cols-[clamp(4rem,9vw,6rem)_minmax(0,40rem)] min-[760px]:gap-x-8 min-[1100px]:grid-cols-[6rem_minmax(0,36rem)_minmax(0,16rem)] min-[1100px]:gap-x-12';
const TEXT_COLUMN = 'col-[1/-1] min-[760px]:col-[2/-1]';
// Rows and top spacing are set where each note column is placed.
const NOTE_COLUMN = 'col-[1/-1] grid gap-5 min-[760px]:col-start-2 min-[1100px]:col-start-3';

/**
 * The rules, as a reference: numbered steps with their numbers hanging in the margin, the
 * key rules in bold, and the edge cases as margin notes. Who wins a round is set as a board.
 */
export default function HowToPlay() {
  useDocumentTitle('How to play · Placeless');

  return (
    <SitePage>
      <div className="mx-auto w-full max-w-[1440px] px-[clamp(16px,6.5vw,96px)] pt-[clamp(24px,5vw,64px)] pb-[clamp(64px,8vw,120px)]">
        <article aria-labelledby="rules-heading" className={`mx-auto max-w-[1248px] ${PAGE_GRID}`}>
          <div className={TEXT_COLUMN}>
            <h1
              id="rules-heading"
              className="text-[length:clamp(2.75rem,7vw,5.25rem)] leading-[0.9] font-[850] font-stretch-[66%] text-balance"
            >
              How to play
            </h1>
            <p className="mt-5 max-w-[56ch] text-body-lg font-medium text-on-counter">
              Placeless is a social bluffing game for 3–15 players. One Spy, one location, and a lot of careful
              questions. Everyone needs their own phone or laptop. Play over a voice or video call, or around
              one table.
            </p>
          </div>

          <ol className="col-[1/-1] mt-[clamp(56px,8vw,96px)] grid grid-cols-subgrid gap-y-[clamp(48px,6vw,72px)]">
            {STEPS.map((step, index) => (
              <li key={step.title} className="col-[1/-1] grid grid-cols-subgrid items-start">
                {/* The list already numbers the steps for screen readers. */}
                <span
                  aria-hidden="true"
                  className="col-start-1 row-start-1 text-[length:clamp(2.5rem,5vw,4.5rem)] leading-[0.8] font-[850] font-stretch-[66%] text-coral-print tabular-nums min-[760px]:row-span-3 min-[760px]:justify-self-end"
                >
                  {index + 1}
                </span>
                <h2 className="col-start-2 row-start-1 self-end text-[length:clamp(1.875rem,3.2vw,2.25rem)] leading-none font-[850] font-stretch-[66%] text-balance min-[760px]:self-start">
                  {step.title}
                </h2>
                <p className={`col-[1/-1] row-start-2 mt-3 ${BODY} min-[760px]:col-[2/3]`}>{step.body}</p>
                {step.notes && (
                  <div className={`${NOTE_COLUMN} row-start-3 mt-5 min-[1100px]:row-start-2 min-[1100px]:mt-1`}>
                    {step.notes.map((note) => (
                      <Note key={note.label} label={note.label}>
                        {note.text}
                      </Note>
                    ))}
                  </div>
                )}
              </li>
            ))}
          </ol>

          {/* A tear line, as on the tickets, between how a round goes and how it's won. */}
          <span
            aria-hidden="true"
            className={`${TEXT_COLUMN} mt-[clamp(72px,9vw,120px)] h-3 perforation-x [--hole-pitch:18px]`}
          />
          <section aria-labelledby="wins-heading" className="col-[1/-1] mt-[clamp(48px,6vw,72px)] grid grid-cols-subgrid">
            <h2
              id="wins-heading"
              className={`${TEXT_COLUMN} text-[length:clamp(2.5rem,5vw,4rem)] leading-[0.95] font-[850] font-stretch-[66%] text-balance`}
            >
              Who wins a round?
            </h2>
            <OutcomeBoard className={`${TEXT_COLUMN} mt-9`} />
            <p className={`col-[1/-1] row-start-3 mt-8 ${BODY} min-[760px]:col-[2/3]`}>
              <Key>Points carry over from round to round</Key>, and the Spy and the location are drawn again at random
              each round. After the last round, <Key>the player with the most points wins</Key>.
            </p>
            <div className={`${NOTE_COLUMN} row-start-4 mt-5 min-[1100px]:row-start-3 min-[1100px]:mt-7`}>
              <Note label="Ties">Tied players share the win.</Note>
              <Note label="New game">The host can then start a new game, which puts everyone back to zero.</Note>
            </div>
            <Link
              to="/play"
              className="press col-[1/-1] row-start-5 mt-10 inline-flex min-h-[54px] items-center justify-self-start rounded-control border-3 border-outline-quiet px-6 text-body-lg font-extrabold text-on-counter hover:bg-row-hover focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-focus min-[760px]:col-start-2"
            >
              Start a game
            </Link>
          </section>
        </article>
      </div>
    </SitePage>
  );
}
