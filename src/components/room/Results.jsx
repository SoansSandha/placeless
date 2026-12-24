import { useEffect, useId, useState } from 'react';
import { RoomFrame } from './RoomFrame';
import { DISABLED, INK, INK_OUTLINE, STUB_BUTTON } from './stubButtons';

// The server needs 3 players who aren't away to start a round (next_round, 0008); nobody
// can join mid-game.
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
  const verdictPrinted = printed > count;
  // The stamp lands once, when the verdict prints; it's the game's only stamp motion.
  const stampClass = verdictPrinted && !reduceMotion ? 'animate-stamp-in motion-reduce:animate-none' : '';
  // What follows the verdict (the host's button, the standings) is there when it prints,
  // without moving: only the votes, the verdict and its stamp print in.
  const afterVerdictClass = verdictPrinted ? '' : 'invisible';
  return { printed, verdictPrinted, printClass, stampClass, afterVerdictClass };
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
      const noun = votes.length === 1 ? 'vote' : 'votes';
      const verb = againstMe === 1 ? 'was' : 'were';
      return { headline: 'You were caught.', line: `${againstMe} of ${votes.length} ${noun} ${verb} for you.` };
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

// Which side took the round, printed above the verdict, in the rules' words (OutcomeBoard).
// The Spy leaving counts as the players' round, though nobody scores.
function sideOf(results) {
  return results.winner === 'spy' ? 'Spy wins' : 'Players win';
}

// Who leads while the votes print: "Sam leads with 2 votes", "Sam and you have 1 vote
// each". Only the votes printed so far count, so the line moves with the count. Who is
// "you" is decided by id: a player could type "you" as their name.
function leaderLine(votes, { meId, nameOf, subjectOf }) {
  const { totals } = tallyVotes(votes);
  if (totals.length === 0) return '';
  const top = totals[0].count;
  const unit = top === 1 ? 'vote' : 'votes';
  const leaders = totals.filter((total) => total.count === top).map((total) => total.id);
  if (leaders.length === 1) {
    return leaders[0] === meId ? `You lead with ${top} ${unit}` : `${nameOf(leaders[0])} leads with ${top} ${unit}`;
  }
  if (leaders.length === 2) return `${subjectOf(leaders[0])} and ${nameOf(leaders[1])} have ${top} ${unit} each`;
  return `${leaders.length} players have ${top} ${unit} each`;
}

// The game's winner, for the last round's headline. Everyone on the top score shares it.
function describeGameResult(players, meId) {
  const topScore = Math.max(0, ...players.map((player) => player.score ?? 0));
  if (topScore === 0) return 'Nobody scored this game.';
  const winners = players.filter((player) => (player.score ?? 0) === topScore);
  const meWon = winners.some((player) => player.id === meId);
  const others = winners.filter((player) => player.id !== meId);

  if (winners.length === 1) return meWon ? 'You win the game.' : `${winners[0].username} wins the game.`;
  if (meWon) {
    return others.length === 1
      ? `You share the win with ${others[0].username}.`
      : `You share the win with ${others.length} others.`;
  }
  return winners.length === 2
    ? `${winners[0].username} and ${winners[1].username} share the win.`
    : `${winners.length} players share the win.`;
}

// A fact printed on the ticket: a label over a value, under a dotted ink rule.
function Field({ label, children }) {
  return (
    <div className="border-t-3 border-dotted border-ink pt-2.5">
      <dt className="text-label uppercase text-ink-on-stock">{label}</dt>
      <dd dir="auto" className="mt-1 text-value font-stretch-[75%] break-words">
        {children}
      </dd>
    </div>
  );
}

// One line of the totals: a name and its votes. A long name takes a second line rather
// than being cut short: two names can differ only at the end.
function TotalRow({ name, count, className = '' }) {
  return (
    <li className={`flex items-baseline justify-between gap-4 border-t-3 border-dotted border-ink py-1.5 text-body-lg ${className}`}>
      <span dir="auto" className="min-w-0 break-words">
        {name}
      </span>
      <span className="font-mono text-value font-bold">{count}</span>
    </li>
  );
}

// What comes next, on the stub under the vote: the host's ink button, or who everyone
// waits for. It sits after the votes so nobody moves on before reading them.
function NextStep({ game, host, gameOver }) {
  const { players, me, nextRound, playAgain } = game;
  const [starting, setStarting] = useState(false);
  const reasonId = useId();
  const here = players.filter((player) => !player.is_away).length;
  const away = players.length - here;
  // With too few seats taken, this game is over. With enough taken but too few players
  // here, it can go on once someone is back, so Next round waits for them.
  const tooFew = !gameOver && players.length < MIN_PLAYERS;
  const waiting = !gameOver && !tooFew && here < MIN_PLAYERS;
  const newGame = gameOver || tooFew;

  const start = async (action) => {
    if (starting) return;
    setStarting(true);
    if (!(await action())) setStarting(false);
  };
  const wide = 'w-full px-7 min-[760px]:w-auto min-[760px]:min-w-[240px]';

  return (
    <div className="mt-8 border-t-3 border-dotted border-ink pt-5 min-[760px]:mt-9">
      {tooFew && (
        <p className="mb-3 max-w-[52ch] text-body font-bold">
          Fewer than {MIN_PLAYERS} players are left, so this game can’t go on. A new game lets others join.
        </p>
      )}
      {me?.is_host ? (
        // Next round keeps its place while it waits, and New game goes after it: someone
        // going away can't put New game, which clears the points, under a finger that was
        // reaching for Next round.
        <div className="flex flex-col gap-2.5 min-[760px]:flex-row">
          <button
            type="button"
            aria-disabled={starting || waiting}
            aria-describedby={waiting ? reasonId : undefined}
            onClick={waiting ? undefined : () => start(newGame ? playAgain : nextRound)}
            className={`${STUB_BUTTON} ${waiting ? DISABLED : INK} ${wide}`}
          >
            {newGame ? 'New game' : 'Next round'}
          </button>
          {waiting && (
            <button
              type="button"
              aria-disabled={starting}
              onClick={() => start(playAgain)}
              className={`${STUB_BUTTON} ${INK_OUTLINE} ${wide}`}
            >
              New game
            </button>
          )}
        </div>
      ) : (
        <p role="status" className="text-body font-bold">
          Waiting for {host ? host.username : 'the host'} to start {newGame ? 'a new game' : 'the next round'}
        </p>
      )}
      {waiting && (
        <p id={reasonId} className="mt-2.5 max-w-[52ch] text-small font-bold text-ink-on-stock">
          The next round needs {MIN_PLAYERS} players: {here} here, {away} away.
          {me?.is_host && ' A new game clears the points and lets others join.'}
        </p>
      )}
    </div>
  );
}

// The result, printed on the biggest paper in the game: a body with the verdict and the
// facts, and a perforated yellow stub holding the vote and what comes next. The body is
// coral while the votes are counted, and turns magenta, the Spy's stock, if the Spy took
// the round: the colour waits for the verdict, so it can't give the result away early.
function VerdictTicket({ game, results }) {
  const { players, me, room, myVote } = game;
  const headId = useId();
  const voteId = useId();
  const votes = results.votes ?? [];
  const tally = tallyVotes(votes);
  const { printed, verdictPrinted, printClass, stampClass, afterVerdictClass } = useReveal(votes.length);
  // The totals count up as the votes print, from the votes printed so far.
  const liveTally = tallyVotes(votes.slice(0, printed));
  // A name's total prints in with its first vote; after that only its number changes.
  // The totals reorder as the votes land, and a moved row would play its print again.
  const newestAccused = votes[printed - 1]?.accused_id;

  const meId = me?.id;
  // How your ticket names a player: "you" for yourself, anyone else as they typed it.
  // `subjectOf` starts a sentence, where only "you" changes, to "You".
  const nameOf = (id) =>
    id === meId ? 'you' : (players.find((player) => player.id === id)?.username ?? 'a player who left');
  const subjectOf = (id) => (id === meId ? 'You' : nameOf(id));
  // Your own vote: the server's record of it, which the results include.
  const myVoteThisRound = votes.find((vote) => vote.voter_id === meId)?.accused_id ?? myVote ?? null;
  const verdict = describeVerdict({ results, meId, myVote: myVoteThisRound, tally, nameOf });
  const meIsSpy = Boolean(meId) && results.spy_id === meId;

  const host = players.find((player) => player.is_host);
  const gameOver = room.current_round >= room.round_count;
  const verdictClass = printClass(verdictPrinted);
  const counting = votes.length > 0 && !verdictPrinted;
  const spyStock = verdictPrinted && results.winner === 'spy';
  // On the last round the game's winner leads, and the round's verdict steps down a size.
  const side = gameOver ? `Last round · ${sideOf(results)}` : sideOf(results);
  const gameResult = gameOver ? describeGameResult(players, meId) : null;
  const headline = gameResult ?? verdict.headline;
  // A short headline prints bigger where the ticket has room. One with long names in it
  // stays a size down, so a 20-letter name isn't broken in two.
  const headlineSize = headline.length <= 30 ? 'text-headline min-[1240px]:text-[68px]' : 'text-headline';

  let noVote = 'The round ended before a vote.';
  if (results.ended_by === 'vote') noVote = 'Nobody voted.';

  return (
    // From 1024px the standings take the column your stub has in the other phases, so the
    // ticket starts at the frame's left edge and the points show without scrolling.
    <div className="grid max-w-[900px] grid-cols-1 min-[1024px]:max-w-none min-[1024px]:grid-cols-[minmax(0,1fr)_280px] min-[1024px]:items-start min-[1024px]:gap-x-10 min-[1240px]:grid-cols-[minmax(0,1fr)_300px]">
      {/* The notches clip box-shadow, so the ticket's shadow comes from this wrapper. */}
      <div className="font-archivo text-ink drop-shadow-ticket">
        <section
          aria-labelledby={headId}
          className={`rounded-t-ticket px-6 pt-10 pb-9 transition-colors duration-200 notch-x [--notch-at:100%] [--notch-radius:22px] min-[760px]:px-14 min-[760px]:pt-14 min-[760px]:pb-12 ${
            spyStock ? 'bg-magenta' : 'bg-coral'
          }`}
        >
          {/* While the votes print, the count fills the space the verdict will take, so
              nothing moves when it lands. */}
          {/* One column, held to the ticket's width, so a long name wraps inside it. */}
          <div className="grid grid-cols-1">
            {counting && (
              <div aria-hidden="true" className="col-start-1 row-start-1">
                <p className="text-label uppercase text-ink-on-stock">Counting the votes…</p>
                <p className="mt-3 text-title font-stretch-[66%] text-balance break-words">
                  {leaderLine(votes.slice(0, printed), { meId, nameOf, subjectOf })}
                </p>
              </div>
            )}
            <div
              className={`col-start-1 row-start-1 min-[760px]:grid min-[760px]:grid-cols-[minmax(0,1fr)_auto] min-[760px]:content-start min-[760px]:gap-x-8 ${verdictClass}`}
            >
              {/* The side is stamped in ink on the paper: over the verdict on a phone, in the
                  ticket's right corner, on two lines, from 760px. On the last round it
                  follows "Last round". */}
              <p className="flex flex-wrap items-center gap-x-3 gap-y-2 text-label uppercase text-ink-on-stock min-[760px]:col-start-2 min-[760px]:row-start-1 min-[760px]:flex-col min-[760px]:items-end">
                {/* The space keeps the two apart for screen readers; flex layout ignores it. */}
                {gameOver && (
                  <>
                    <span>Last round</span>{' '}
                  </>
                )}
                <span
                  className={`inline-block rounded-control border-3 border-ink px-3 py-1 text-value tracking-[0.02em] text-ink font-stretch-[75%] min-[760px]:w-min min-[760px]:border-4 min-[760px]:px-4 min-[760px]:py-2.5 min-[760px]:text-center min-[760px]:text-title min-[760px]:font-stretch-[66%] ${stampClass}`}
                >
                  {sideOf(results)}
                </span>
              </p>
              <div className="mt-4 min-w-0 min-[760px]:col-start-1 min-[760px]:row-start-1 min-[760px]:mt-0">
                <h2
                  id={headId}
                  className={`${headlineSize} font-stretch-[66%] text-balance break-words`}
                >
                  {headline}
                </h2>
                {gameResult && (
                  <p className="mt-5 text-title font-stretch-[66%] text-balance break-words">{verdict.headline}</p>
                )}
                <p className="mt-3 max-w-[48ch] text-body-lg text-pretty break-words">{verdict.line}</p>
              </div>
            </div>
          </div>
          {/* One fact a line on a narrow phone: two columns there break "Medieval Tournament"
              and long names mid-word. */}
          <dl
            className={`mt-8 grid grid-cols-1 gap-x-7 gap-y-5 min-[400px]:grid-cols-2 ${
              results.ended_by === 'guess' ? 'min-[760px]:grid-cols-3' : ''
            } ${verdictClass}`}
          >
            <Field label="The Spy">{meIsSpy ? 'You' : (results.spy_username ?? 'Left the game')}</Field>
            <Field label="The location">{results.location}</Field>
            {results.ended_by === 'guess' && (
              <Field label="The guess">
                {results.spy_guess} · {results.winner === 'spy' ? 'Right' : 'Wrong'}
              </Field>
            )}
          </dl>
        </section>

        {/* The tear line runs along the seam, between the notches. It sits outside both
            halves because their notch masks would clip it. */}
        <div aria-hidden="true" className="relative z-10 h-0">
          <span className="perforation-x holes-counter absolute inset-x-[30px] top-0 h-3.5 -translate-y-1/2 [--hole-radius:4.5px] [--hole-pitch:22px]" />
        </div>

        <section
          aria-labelledby={voteId}
          className="rounded-b-ticket bg-yellow px-6 pt-9 pb-5 notch-x [--notch-at:0%] [--notch-radius:22px] min-[760px]:px-14 min-[760px]:pt-11 min-[760px]:pb-7"
        >
          {votes.length > 0 ? (
            <div className="grid grid-cols-1 gap-6 min-[760px]:grid-cols-[minmax(0,1fr)_minmax(0,260px)] min-[760px]:gap-12">
              <div>
                <h3 id={voteId} className="text-label uppercase text-ink-on-stock">
                  The vote
                </h3>
                <ol className="mt-3 grid grid-cols-1 gap-1.5">
                  {votes.map((vote, index) => (
                    <li
                      key={vote.voter_id}
                      className={`text-body-lg text-pretty break-words ${printClass(printed > index)}`}
                    >
                      {/* <bdi> keeps a right-to-left name from reordering the sentence. */}
                      <bdi>{subjectOf(vote.voter_id)}</bdi> voted for <bdi>{nameOf(vote.accused_id)}</bdi>
                    </li>
                  ))}
                </ol>
              </div>
              <div>
                <p className="text-label uppercase text-ink-on-stock">Totals</p>
                {/* The full list, unseen, holds the space, and the live count sits on top of
                    it, so the stub doesn't grow as the votes come in. */}
                <div className="mt-3 grid grid-cols-1">
                  <ul aria-hidden="true" className="invisible col-start-1 row-start-1">
                    {tally.totals.map((total) => (
                      <TotalRow key={total.id} name={subjectOf(total.id)} count={total.count} />
                    ))}
                  </ul>
                  <ul className="col-start-1 row-start-1">
                    {liveTally.totals.map((total) => (
                      <TotalRow
                        key={total.id}
                        name={subjectOf(total.id)}
                        count={total.count}
                        className={total.count === 1 && total.id === newestAccused ? printClass(true) : ''}
                      />
                    ))}
                  </ul>
                </div>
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
          <div className={afterVerdictClass}>
            <NextStep game={game} host={host} gameOver={gameOver} />
          </div>
          {/* The room and round are in the room bar above, so the foot carries only whose
              ticket this is. */}
          <p dir="auto" className="mt-6 truncate text-small font-bold text-ink-on-stock">
            {me?.username}
          </p>
        </section>
      </div>

      {/* Screen readers hear the verdict once, after the votes. */}
      <p role="status" className="sr-only">
        {verdictPrinted ? [`${side}.`, gameResult, verdict.headline, verdict.line].filter(Boolean).join(' ') : ''}
      </p>

      <Standings players={players} meId={meId} gameOver={gameOver} className={afterVerdictClass} />
    </div>
  );
}

// Everyone's points, best first. Equal scores share a rank and the next rank skips
// ahead: 1, 1, 3. `relative` keeps them above the ticket's shadow, which would dim them.
function Standings({ players, meId, gameOver, className }) {
  const headingId = useId();
  const standings = [...players].sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
  const topScore = standings[0]?.score ?? 0;

  return (
    <section aria-labelledby={headingId} className={`relative mt-10 font-archivo min-[1024px]:mt-0 ${className}`}>
      <h2 id={headingId} className="text-value font-stretch-[75%]">
        {gameOver ? 'Final standings' : 'Standings'}
      </h2>
      <ol className="mt-3 grid grid-cols-1 gap-1.5 min-[760px]:grid-cols-2 min-[760px]:gap-2 min-[1024px]:grid-cols-1 min-[1024px]:gap-1.5">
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
              <span className="w-6 shrink-0 font-mono text-data text-quiet">{rank}</span>
              <div className="min-w-0 flex-1">
                <p dir="auto" className={`break-words ${winner ? 'text-value font-stretch-[75%] min-[1024px]:max-[1240px]:text-body-lg min-[1024px]:max-[1240px]:font-stretch-[100%]' : 'text-body-lg'}`}>
                  {player.username}
                </p>
                {tags && <p className="text-small text-quiet">{tags}</p>}
              </div>
              <span className="shrink-0 font-mono text-body font-bold">{points(player.score)}</span>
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
      <div className="px-5 pt-2 min-[760px]:px-0 min-[760px]:pt-6">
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
