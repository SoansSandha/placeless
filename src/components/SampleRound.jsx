import { RoleCard } from './room/RoleCard';
import { PlayerBoard } from './room/PlayerBoard';
import { Stub } from './room/Stub';
import { STUB_BUTTON, INK, INK_OUTLINE } from './room/stubButtons';

// A made-up group, seen from Priya's phone.
const PRIYA = { id: 'sample-priya', username: 'Priya', location: 'Beach', is_spy: false };
const PLAYERS = [
  { id: PRIYA.id, username: 'Priya', is_host: true },
  { id: 'sample-sam', username: 'Sam' },
  { id: 'sample-ana', username: 'Ana', wants_vote: true },
  { id: 'sample-jo', username: 'Jo' },
];
const VOTES = ['You voted for Sam', 'Ana voted for Sam', 'Jo voted for Sam', 'Sam voted for Ana'];

/** Step 2: the vote status line and the players, as the round shows them. */
function SampleBoard() {
  return (
    <div>
      {/* By night the vote prints yellow on the counter; by day, ink on a yellow label. */}
      <p className="-ml-2 inline-block rounded-control bg-yellow px-2 py-[3px] text-body font-semibold text-vote-print dark:ml-0 dark:bg-transparent dark:p-0">
        Ana wants a vote · 1 of 2 needed
      </p>
      <p className="mt-1.5 mb-3 text-small text-quiet">A vote starts when half the players here ask: 2 of 4.</p>
      <PlayerBoard players={PLAYERS} meId={PRIYA.id} showVoteRequests rows />
    </div>
  );
}

/** Step 3: Priya has picked Sam, and her stub asks her to confirm. */
function SampleVoteStub() {
  return (
    <Stub tone="yellow" sample name={PRIYA.username}>
      <p className="text-label uppercase text-ink-on-stock">Your vote</p>
      <p className="mt-1 text-title font-stretch-[66%]">Vote for Sam?</p>
      <p className="mt-1 text-small font-bold text-ink-on-stock">You can’t change it after.</p>
      <div className="mt-4 grid grid-cols-[auto_minmax(0,1fr)] gap-2.5">
        <span className={`${STUB_BUTTON} ${INK_OUTLINE} flex items-center whitespace-nowrap`}>Not yet</span>
        <span className={`${STUB_BUTTON} ${INK} flex items-center justify-center`}>Vote</span>
      </div>
    </Stub>
  );
}

/** Step 4: the verdict ticket, small: the verdict on coral, the votes on the stub. */
function SampleVerdict() {
  return (
    <div className="text-ink drop-shadow-stub">
      <div className="rounded-t-ticket bg-coral px-5 pt-6 pb-6 notch-x [--notch-at:100%] [--notch-radius:16px]">
        <p className="text-label uppercase">
          <span className="inline-block rounded-control border-3 border-ink px-2 py-0.5">Players win</span>
        </p>
        <p className="mt-2 text-title font-stretch-[66%]">You caught the Spy.</p>
        <p className="mt-2 text-body text-pretty">Sam was the Spy. You voted for them.</p>
        <dl className="mt-4 grid grid-cols-2 gap-x-5">
          <div className="border-t-3 border-dotted border-ink pt-2">
            <dt className="text-label uppercase text-ink-on-stock">The Spy</dt>
            <dd className="mt-0.5 text-value font-stretch-[75%]">Sam</dd>
          </div>
          <div className="border-t-3 border-dotted border-ink pt-2">
            <dt className="text-label uppercase text-ink-on-stock">The location</dt>
            <dd className="mt-0.5 text-value font-stretch-[75%]">Beach</dd>
          </div>
        </dl>
      </div>
      {/* The tear line runs along the seam, between the notches, outside both masks. */}
      <div className="relative z-10 h-0">
        <span className="perforation-x holes-counter absolute inset-x-5 top-0 h-3 -translate-y-1/2 [--hole-pitch:18px]" />
      </div>
      <div className="rounded-b-ticket bg-yellow px-5 pt-6 pb-4 notch-x [--notch-at:0%] [--notch-radius:16px]">
        <p className="text-label uppercase text-ink-on-stock">The vote</p>
        <ol className="mt-2 grid gap-1 text-body">
          {VOTES.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ol>
        <p className="mt-4 text-small font-bold text-ink-on-stock">Priya</p>
      </div>
    </div>
  );
}

const STEPS = [
  {
    title: 'Hold to read your secret',
    text: 'One of you is the Spy. Everyone else gets the same location. Press and hold to read yours; let go and it’s covered again. Try this one.',
    piece: <RoleCard me={PRIYA} sample />,
    live: true,
  },
  {
    title: 'Question each other',
    text: 'Take turns asking about the location, out loud. When you think you know who the Spy is, ask for a vote. It starts once half of you have asked.',
    piece: <SampleBoard />,
  },
  {
    title: 'Vote for the Spy',
    text: 'Pick a player, then confirm. Nobody sees who voted for whom until the vote closes.',
    piece: <SampleVoteStub />,
  },
  {
    title: 'Find out who it was',
    text: 'The votes appear one at a time, then the verdict: who the Spy was, and where you were.',
    piece: <SampleVerdict />,
  },
];

/**
 * "A round in thirty seconds": four steps, each beside a still piece of the real game
 * in sample data. Only the first piece works, the hold-to-read stub; the others are
 * pictures of the game, so they're hidden from screen readers and can't be focused,
 * and the step's words carry what they show.
 *
 * On a wide screen the steps read as one strip of paper: a tear line runs from each number
 * to the next, and the first and last steps (your secret, the verdict) get the wider columns.
 */
export function SampleRound({ headingClass, leadClass }) {
  return (
    <section aria-labelledby="round-heading">
      <h2 id="round-heading" className={headingClass}>
        A round in thirty seconds
      </h2>
      <p className={leadClass}>A made-up group of four: Priya, Sam, Ana and Jo. This is what Priya sees.</p>
      <ol className="mt-10 grid gap-x-8 gap-y-14 min-[760px]:grid-cols-2 min-[1100px]:grid-cols-4 min-[1280px]:grid-cols-[1.25fr_0.9fr_0.9fr_1.25fr]">
        {STEPS.map((step, index) => (
          <li key={step.title} className="row-span-2 grid grid-rows-subgrid gap-y-6">
            <div>
              {/* The line crosses the gap between columns and stops 12px short of the next
                  number; the last one ends with its column. */}
              <div className="flex items-center gap-3">
                <p className="font-mono text-data font-bold text-coral-print">Step {index + 1}</p>
                <span
                  aria-hidden="true"
                  className={`hidden h-2 flex-1 perforation-x [--hole-pitch:14px] [--hole-radius:3px] min-[1100px]:block ${
                    index < STEPS.length - 1 ? '-mr-5' : ''
                  }`}
                />
              </div>
              <h3 className="mt-3 text-value font-stretch-[75%]">{step.title}</h3>
              <p className="mt-2 max-w-[42ch] text-body text-pretty text-quiet">{step.text}</p>
            </div>
            {step.live ? (
              <div className="max-w-[320px]">{step.piece}</div>
            ) : (
              <div aria-hidden="true" inert className="max-w-[320px]">
                {step.piece}
              </div>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
