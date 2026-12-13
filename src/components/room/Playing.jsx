import { useEffect, useState } from 'react';
import { RoomFrame } from './RoomFrame';
import { PlayerBoard } from './PlayerBoard';
import { RoleCard } from './RoleCard';
import { LocationsSheet } from './LocationsSheet';

// Long enough to read, short enough not to linger over the next thing that happens.
const NOTICE_MS = 8000;

// "Sam wants a vote", "You and Sam want a vote", "3 players want a vote".
function askersPhrase(askers, meId) {
  const names = askers
    .slice()
    .sort((a, b) => (b.id === meId) - (a.id === meId))
    .map((player) => (player.id === meId ? 'You' : player.username));
  if (names.length === 1) return names[0] === 'You' ? 'You want a vote' : `${names[0]} wants a vote`;
  if (names.length === 2) return `${names[0]} and ${names[1]} want a vote`;
  return `${names.length} players want a vote`;
}

function VoteStatus({ players, meId }) {
  // A vote starts once at least half the players here ask. Players who are away don't
  // count either way (the same rule as the server's _start_vote_if_called).
  const here = players.filter((player) => !player.is_away);
  const askers = here.filter((player) => player.wants_vote);
  const needed = Math.max(1, Math.ceil(here.length / 2));
  const anyoneAway = here.length < players.length;

  let line = 'No one has asked for a vote yet';
  if (askers.length >= needed) line = 'Vote starting';
  else if (askers.length > 0) line = `${askersPhrase(askers, meId)} · ${askers.length} of ${needed} needed`;
  const live = askers.length > 0;

  return (
    <div>
      {/* By night the vote prints yellow on the counter; by day, ink on a yellow label. */}
      <p
        aria-live="polite"
        className={`text-body font-semibold text-pretty min-[760px]:text-[18px] ${
          live
            ? '-ml-2 inline-block rounded-control bg-yellow px-2 py-[3px] text-vote-print dark:ml-0 dark:bg-transparent dark:p-0'
            : 'text-quiet'
        }`}
      >
        {line}
      </p>
      <p className="mt-1.5 max-w-[62ch] text-small text-quiet">
        A vote starts when half the players here ask: {needed} of {here.length}.
        {anyoneAway && ' Away players don’t count.'}
      </p>
    </div>
  );
}

export function Playing({ game }) {
  const { players, me, callVote, spyGuess } = game;
  const [sheet, setSheet] = useState({ open: false, instant: false });
  const [notice, setNotice] = useState(null);
  const myWantsVote = players.find((player) => player.id === me?.id)?.wants_vote ?? false;

  useEffect(() => {
    if (!notice) return undefined;
    const id = setTimeout(() => setNotice(null), NOTICE_MS);
    return () => clearTimeout(id);
  }, [notice]);

  // Everyone confirms the same way, so nobody's screen gives a role away. Only the Spy's
  // confirm sends anything; the server would refuse anyone else's (spy_guess checks).
  const handleGuess = (place) => {
    setSheet({ open: false, instant: false });
    if (me?.is_spy) spyGuess(place);
    else setNotice({ text: 'Only the Spy can guess, so nothing was sent.', at: Date.now() });
  };

  const actions = (
    // The two buttons share the column's width until 1100px, where the column has room
    // for each at its own width.
    <div className="grid grid-cols-[1.4fr_1fr] gap-2.5 min-[1100px]:flex min-[1100px]:gap-3">
      <button
        type="button"
        aria-pressed={myWantsVote}
        onClick={callVote}
        className={`press min-h-[54px] cursor-pointer rounded-control border-3 border-vote-print px-4 py-1.5 text-body-lg leading-[1.1] font-extrabold focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-focus min-[1100px]:min-w-[240px] min-[1100px]:px-7 ${
          myWantsVote ? 'bg-yellow text-ink' : 'bg-transparent text-vote-print'
        }`}
      >
        {myWantsVote ? 'Cancel your vote request' : 'Ask for a vote'}
      </button>
      <button
        type="button"
        aria-haspopup="dialog"
        // A keyboard press opens the sheet without motion (detail is 0 for a key's click).
        onClick={(event) => setSheet({ open: true, instant: event.detail === 0 })}
        className="press min-h-[54px] cursor-pointer rounded-control border-3 border-outline-quiet bg-transparent px-4 text-body-lg font-extrabold text-on-counter focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-focus min-[1100px]:min-w-[180px] min-[1100px]:px-7"
      >
        Locations
      </button>
    </div>
  );

  return (
    <RoomFrame
      game={game}
      notice={notice?.text}
      status={<VoteStatus players={players} meId={me?.id} />}
      actions={actions}
      stub={<RoleCard me={me} />}
    >
      {/* No host controls mid-round: handing over host is a lobby decision, and a stray
          tap here would move the host mid-game. */}
      <div className="px-4 min-[760px]:px-0">
        <PlayerBoard players={players} meId={me?.id} showVoteRequests />
      </div>

      <LocationsSheet
        open={sheet.open}
        instant={sheet.instant}
        onClose={() => setSheet({ open: false, instant: false })}
        onGuess={handleGuess}
      />
    </RoomFrame>
  );
}
