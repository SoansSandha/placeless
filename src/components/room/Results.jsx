import { useEffect, useId, useState } from 'react';
import { RoomFrame } from './RoomFrame';
import { serialFor } from './serial';
import { INK, STUB_BUTTON } from './stubButtons';

// The server needs 3 players to start a round; nobody can join mid-game.
const MIN_PLAYERS = 3;
// The reveal (DESIGN.md → "Signature: the verdict ticket"): the votes print one at a
// time, 400ms apart, and all of them within 4 seconds in a big room; then the verdict.
const VOTE_INTERVAL_MS = 400;
const REVEAL_BUDGET_MS = 4000;

function points(score) {
  return score === 1 ? '1 pt' : `${score ?? 0} pts`;
}

// How many vote lines have printed; `count + 1` means the verdict has printed too.
// Under reduced motion everything is printed from the start.
function useReveal(count) {
  const [reduceMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [printed, setPrinted] = useState(reduceMotion ? count + 1 : 0);

  useEffect(() => {
    if (printed > count) return undefined;
    const interval = count > 0 ? Math.min(VOTE_INTERVAL_MS, REVEAL_BUDGET_MS / count) : 0;
    // The first vote prints at once; each next step waits one interval.
    const id = setTimeout(() => setPrinted((step) => step + 1), printed === 0 ? 0 : interval);
    return () => clearTimeout(id);
  }, [printed, count]);

  // Not yet printed: invisible but still taking its space, so nothing else moves.
  const printClass = (isPrinted) =>
    isPrinted ? (reduceMotion ? '' : 'animate-print-in motion-reduce:animate-none') : 'invisible';
  return { printed, verdictPrinted: printed > count, printClass };
}

// Votes per player, most first. `tied` is true when the top count is shared.
function tallyVotes(votes) {
  const counts = new Map();
  for (const vote of votes) counts.set(vote.accused_id, (counts.get(vote.accused_id) ?? 0) + 1);
  const totals = [...counts].map(([id, count]) => ({ id, count })).sort((a, b) => b.count - a.count);
  const tied = totals.length > 1 && totals[0].count === totals[1].count;
  return { totals, top: totals[0] ?? null, tied };
}

// The verdict, written for the player reading it, and the line under it.
function describeVerdict({ results, meId, myVote, tally, nameOf }) {
  const meIsSpy = Boolean(meId) && results.spy_id === meId;
  const spyName = results.spy_username ?? 'A player who left';
  const votes = results.votes ?? [];

  if (results.ended_by === 'spy_left') {
    return {
      headline: 'The Spy left.',
      line: results.spy_username
        ? `${results.spy_username} was the Spy. Nobody scores this round.`
        : 'Nobody scores this round.',
    };
  }

  if (results.ended_by === 'guess') {
    const right = results.winner === 'spy';
    if (meIsSpy) {
      return right
        ? { headline: 'You found the location.', line: `It was ${results.location}.` }
        : { headline: 'You guessed wrong.', line: `It was ${results.location}, not ${results.spy_guess}.` };
    }
    return {
      headline: right ? 'The Spy found the location.' : 'The Spy guessed wrong.',
      line: `${spyName} was the Spy.`,
    };
  }

  // The round ended on the vote.
  if (results.winner === 'players') {
    if (meIsSpy) {
      const againstMe = votes.filter((vote) => vote.accused_id === meId).length;
      return { headline: 'You were caught.', line: `${againstMe} of ${votes.length} votes were for you.` };
    }
    let mine = 'You didn’t vote.';
    if (myVote === results.spy_id) mine = 'You voted for them.';
    else if (myVote) mine = `You voted for ${nameOf(myVote)}.`;
    return { headline: 'You caught the Spy.', line: `${spyName} was the Spy. ${mine}` };
  }

  let why = `Most votes went to ${tally.top ? nameOf(tally.top.id) : 'someone else'}.`;
  if (votes.length === 0) why = 'Nobody voted.';
  else if (tally.tied) why = 'The vote was tied.';
  if (meIsSpy) return { headline: 'You got away with it.', line: why };
  return { headline: 'The Spy got away.', line: `${spyName} was the Spy. ${why}` };
}

// A fact printed on the ticket: a label over a value, under a dotted ink rule.
function Field({ label, children }) {
  return (
    <div className="border-t-3 border-dotted border-ink pt-2.5">
      <dt className="text-label uppercase text-ink-on-stock">{label}</dt>
      <dd className="mt-1 text-value font-stretch-[75%] break-words">{children}</dd>
    </div>
  );
}

// What comes next, on the ticket body: the host's ink button, or who everyone waits for.
function NextStep({ game, host, gameOver, tooFew }) {
  const { me, nextRound, playAgain } = game;
  const [starting, setStarting] = useState(false);
  const newGame = gameOver || tooFew;

  const start = async () => {
    setStarting(true);
    if (!(await (newGame ? playAgain() : nextRound()))) setStarting(false);
  };

  return (
    <div className="mt-8 min-[760px]:mt-10">
      {tooFew && (
        <p className="mb-3 max-w-[52ch] text-body font-bold">
          Fewer than {MIN_PLAYERS} players are left, so this game can’t go on. A new game lets others join.
        </p>
      )}
      {me?.is_host ? (
        <button
          type="button"
          aria-disabled={starting}
          onClick={starting ? undefined : start}
          className={`${STUB_BUTTON} ${INK} w-full px-7 min-[760px]:w-auto min-[760px]:min-w-[240px]`}
        >
          {newGame ? 'New game' : 'Next round'}
        </button>
      ) : (
        <p role="status" className="text-body font-bold">
          Waiting for {host ? host.username : 'the host'} to start {newGame ? 'a new game' : 'the next round'}
        </p>
      )}
    </div>
  );
}

// The result, printed on the biggest paper in the game: a coral body with the verdict
// and the facts, and a perforated yellow stub holding the vote.
function VerdictTicket({ game, results }) {
  const { players, me, room, myVote } = game;
  const headId = useId();
  const voteId = useId();
  const votes = results.votes ?? [];
  const tally = tallyVotes(votes);
  const { printed, verdictPrinted, printClass } = useReveal(votes.length);

  const meId = me?.id;
  const nameOf = (id) =>
    id === meId ? 'you' : (players.find((player) => player.id === id)?.username ?? 'a player who left');
  const capitalised = (name) => name.charAt(0).toUpperCase() + name.slice(1);
  // Your own vote: the server's record of it, which the results include.
  const myVoteThisRound = votes.find((vote) => vote.voter_id === meId)?.accused_id ?? myVote ?? null;
  const verdict = describeVerdict({ results, meId, myVote: myVoteThisRound, tally, nameOf });
  const meIsSpy = Boolean(meId) && results.spy_id === meId;

  const host = players.find((player) => player.is_host);
  const gameOver = room.current_round >= room.round_count;
  const tooFew = !gameOver && players.length < MIN_PLAYERS;
  const verdictClass = printClass(verdictPrinted);
  const serial = serialFor(meId);

  let noVote = 'The round ended before a vote.';
  if (results.ended_by === 'vote') noVote = 'Nobody voted.';

  return (
    <>
      {/* The notches clip box-shadow, so the ticket's shadow comes from this wrapper. */}
      <div className="mx-auto w-full max-w-[900px] font-archivo text-ink drop-shadow-ticket">
        <section
          aria-labelledby={headId}
          className="rounded-t-ticket bg-coral px-6 pt-10 pb-9 notch-x [--notch-at:100%] [--notch-radius:22px] min-[760px]:px-14 min-[760px]:pt-14 min-[760px]:pb-12"
        >
          <h2 id={headId} className={`text-headline font-stretch-[66%] text-balance ${verdictClass}`}>
            {verdict.headline}
          </h2>
          <p className={`mt-3 max-w-[48ch] text-body-lg text-pretty ${verdictClass}`}>{verdict.line}</p>
          <dl className={`mt-8 grid grid-cols-2 gap-x-7 gap-y-5 min-[760px]:grid-cols-3 ${verdictClass}`}>
            <Field label="The Spy">{meIsSpy ? 'You' : (results.spy_username ?? 'Left the game')}</Field>
            <Field label="The location">{results.location}</Field>
            {results.ended_by === 'guess' && (
              <Field label="The guess">
                {results.spy_guess} · {results.winner === 'spy' ? 'Right' : 'Wrong'}
              </Field>
            )}
          </dl>
          <div className={verdictClass}>
            <NextStep game={game} host={host} gameOver={gameOver} tooFew={tooFew} />
          </div>
        </section>

        <section
          aria-labelledby={voteId}
          className="relative rounded-b-ticket bg-yellow px-6 pt-9 pb-5 notch-x [--notch-at:0%] [--notch-radius:22px] min-[760px]:px-14 min-[760px]:pt-11 min-[760px]:pb-7"
        >
          {/* The tear line between the body and the stub. */}
          <span
            aria-hidden="true"
            className="perforation-x holes-counter absolute inset-x-[30px] top-1 h-3.5 [--hole-radius:4.5px] [--hole-pitch:22px]"
          />
          {votes.length > 0 ? (
            <div className="grid gap-6 min-[760px]:grid-cols-[minmax(0,1fr)_minmax(0,260px)] min-[760px]:gap-12">
              <div>
                <h3 id={voteId} className="text-label uppercase text-ink-on-stock">
                  The vote
                </h3>
                <ol className="mt-3 grid gap-1.5">
                  {votes.map((vote, index) => (
                    <li key={vote.voter_id} className={`text-body-lg text-pretty ${printClass(printed > index)}`}>
                      {capitalised(nameOf(vote.voter_id))} voted for {nameOf(vote.accused_id)}
                    </li>
                  ))}
                </ol>
              </div>
              <div className={verdictClass}>
                <p className="text-label uppercase text-ink-on-stock">Totals</p>
                <ul className="mt-3">
                  {tally.totals.map((total) => (
                    <li
                      key={total.id}
                      className="flex items-baseline justify-between gap-4 border-t-3 border-dotted border-ink py-1.5 text-body-lg"
                    >
                      <span className="min-w-0 truncate">{capitalised(nameOf(total.id))}</span>
                      <span className="text-value font-stretch-[75%] tabular-nums">{total.count}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ) : (
            <>
              <h3 id={voteId} className="text-label uppercase text-ink-on-stock">
                The vote
              </h3>
              <p className={`mt-2 text-body-lg ${verdictClass}`}>{noVote}</p>
            </>
          )}
          <div className="mt-6 flex items-baseline justify-between gap-4 text-ink-on-stock">
            <span className="min-w-0 truncate text-small font-bold">{me?.username}</span>
            {serial && <span className="shrink-0 text-serial font-stretch-[70%] tabular-nums">No {serial}</span>}
          </div>
        </section>
      </div>

      {/* Screen readers hear the verdict once, after the votes. */}
      <p role="status" className="sr-only">
        {verdictPrinted ? `${verdict.headline} ${verdict.line}` : ''}
      </p>

      <Standings players={players} meId={meId} gameOver={gameOver} className={verdictClass} />
    </>
  );
}

// Everyone's points, best first. Equal scores share a rank and the next rank skips
// ahead: 1, 1, 3.
function Standings({ players, meId, gameOver, className }) {
  const headingId = useId();
  const standings = [...players].sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
  const topScore = standings[0]?.score ?? 0;

  return (
    <section aria-labelledby={headingId} className={`mx-auto mt-10 w-full max-w-[900px] font-archivo ${className}`}>
      <h2 id={headingId} className="text-label uppercase text-quiet">
        {gameOver ? 'Final standings' : 'Standings'}
      </h2>
      <ol className="mt-3 grid gap-1.5 min-[760px]:grid-cols-2 min-[760px]:gap-2">
        {standings.map((player) => {
          const rank = 1 + standings.filter((other) => (other.score ?? 0) > (player.score ?? 0)).length;
          const winner = gameOver && topScore > 0 && (player.score ?? 0) === topScore;
          const tags = [player.id === meId && 'You', player.is_host && 'Host', winner && 'Winner', player.is_away && 'Away']
            .filter(Boolean)
            .join(' · ');
          return (
            <li
              key={player.id}
              className={`flex min-h-[52px] items-center gap-3 rounded-control px-4 py-1.5 ${
                player.is_away ? 'bg-row-away text-quiet' : 'bg-row text-on-counter'
              }`}
            >
              <span className="w-6 shrink-0 text-serial font-stretch-[70%] tabular-nums text-quiet">{rank}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-body-lg">{player.username}</p>
                {tags && <p className="text-small text-quiet">{tags}</p>}
              </div>
              <span className="shrink-0 text-serial font-stretch-[70%] tabular-nums text-quiet">
                {points(player.score)}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

export function Results({ game }) {
  const { results, room } = game;
  // A new round's results are a new ticket, so the reveal plays again.
  const roundKey = `${room.started_at}:${room.current_round}`;

  return (
    <RoomFrame game={game}>
      <div className="px-4 pt-2 min-[760px]:px-0 min-[760px]:pt-6">
        {results ? (
          <VerdictTicket key={roundKey} game={game} results={results} />
        ) : (
          // The results arrive a beat after the room flips to 'ended'.
          <p role="status" className="py-10 text-center font-archivo text-body text-quiet">
            Counting the votes…
          </p>
        )}
      </div>
    </RoomFrame>
  );
}
