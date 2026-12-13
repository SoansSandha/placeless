import { useEffect, useState } from 'react';
import { Button } from '../Button';
import { PlayerList } from './PlayerList';
import { Timer } from './Timer';

// Same rule as the server (0008): for the first 30 seconds of a vote, players who
// are away are still waited for. After that, only players who are here count.
const AWAY_GRACE_MS = 30 * 1000;

function useAwayGraceOver(votingStartedAt, offsetMs) {
  const graceEnd = new Date(votingStartedAt ?? 0).getTime() + AWAY_GRACE_MS;
  const [over, setOver] = useState(() => Date.now() + offsetMs >= graceEnd);
  useEffect(() => {
    const check = () => setOver(Date.now() + offsetMs >= graceEnd);
    check();
    const id = setTimeout(check, Math.max(0, graceEnd - (Date.now() + offsetMs)) + 100);
    return () => clearTimeout(id);
  }, [graceEnd, offsetMs]);
  return over;
}

export function Voting({ game }) {
  const { players, me, votes, room, castVote, expireVote, skipVote, clockOffset } = game;
  // Optimistic pick: marks the row and locks the list while the vote round-trips,
  // so a fast double-tap can't look like a changed vote (the server only honours
  // the first anyway).
  const [pickedId, setPickedId] = useState(null);

  // only count votes from the current round (supports "Play Again")
  const roundVotes = votes.filter((v) => v.round === room.current_round);
  // Once my vote is stored, that's the truth; until then, the optimistic pick.
  const selectedId = roundVotes.find((v) => v.voter_id === me?.id)?.accused_id ?? pickedId;
  const locked = selectedId !== null;

  // who the vote is still waiting for: everyone, minus away players once the
  // grace period is over (anyone who already voted always counts)
  const graceOver = useAwayGraceOver(room.voting_started_at, clockOffset);
  const votedIds = new Set(roundVotes.map((v) => v.voter_id));
  const expected = players.filter((p) => votedIds.has(p.id) || !p.is_away || !graceOver).length;

  // No per-player tallies while the vote is open: seeing where votes land would
  // let later voters pile on. Only the number of votes cast is shown.
  const handleVote = async (accusedId) => {
    setPickedId(accusedId);
    const ok = await castVote(accusedId);
    if (!ok) setPickedId(null); // vote didn't go through — let them retry
  };

  return (
    <div className="w-full max-w-[560px] mx-auto">
      <div className="text-center mb-6">
        <h2 className="text-[32px] font-black tracking-[-1px] text-[#0d253d] dark:text-[#eef1fb]">Who&apos;s the Spy?</h2>
        {room.voting_started_at && (
          <div className="mt-3">
            <Timer startedAt={room.voting_started_at} durationMinutes={5} onExpire={expireVote} offsetMs={clockOffset} />
          </div>
        )}
        <p className="text-[#64748d] dark:text-[#8b95b8] font-medium mt-2">
          {locked ? 'Vote locked in. Waiting for everyone… ' : 'Tap the player you suspect. '}
          <span className="tnum font-bold text-[#533afd] dark:text-[#b9b9f9]">
            {roundVotes.length} of {expected} voted
          </span>
        </p>
      </div>

      <PlayerList
        players={players}
        meId={me?.id}
        selectedId={selectedId}
        onSelect={locked ? null : handleVote}
        disabledIds={locked ? players.map((p) => p.id) : [me?.id]}
      />

      {me?.is_host && (
        <div className="mt-6 text-center">
          <Button variant="ghost" className="px-6 py-3 text-sm" onClick={skipVote}>
            Skip &amp; reveal now
          </Button>
          <p className="text-[#64748d] dark:text-[#8b95b8] text-xs mt-1">Host only — for when someone&apos;s away.</p>
        </div>
      )}
    </div>
  );
}
