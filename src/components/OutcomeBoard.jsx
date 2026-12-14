// Every way a round can end, in the rules page's words. They mirror what the database
// functions score (supabase/migrations/, mainly 0003 and 0008): change both together.
const OUTCOMES = [
  { when: 'The Spy gets the most votes, with no tie', points: 'Everyone who voted for the Spy scores 1 point', winner: 'Players win' },
  { when: 'Someone else gets the most votes, the top spot is tied, or nobody votes', points: 'The Spy scores 1 point', winner: 'Spy wins' },
  { when: 'The Spy guesses the location correctly', points: 'The Spy scores 1 point', winner: 'Spy wins' },
  { when: 'The Spy guesses the location wrong', points: 'Nobody scores', winner: 'Players win' },
  { when: 'The Spy leaves the game mid-round', points: 'Nobody scores', winner: 'Players win' },
];

/**
 * Who wins a round, set as a board: one row per outcome, with what happened, who scores
 * and who wins. On the homepage and the rules page.
 */
export function OutcomeBoard({ className = '' }) {
  return (
    <ul className={`grid gap-1.5 ${className}`}>
      {OUTCOMES.map((outcome) => (
        <li
          key={outcome.when}
          className="grid gap-1 rounded-control bg-row px-4 py-3.5 min-[760px]:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_7.5rem] min-[760px]:items-baseline min-[760px]:gap-6 min-[760px]:px-5"
        >
          <span className="text-body-lg">{outcome.when}</span>
          <span className="text-body text-quiet">{outcome.points}</span>
          <span className="text-label uppercase min-[760px]:text-right">{outcome.winner}</span>
        </li>
      ))}
    </ul>
  );
}
