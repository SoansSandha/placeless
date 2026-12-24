import { useEffect, useId, useRef, useState } from 'react';
import { useFocusAfterRender } from '../../hooks/useFocusAfterRender';
import { RoomFrame } from './RoomFrame';
import { PlayerBoard } from './PlayerBoard';
import { RoleCard } from './RoleCard';
import { Stub } from './Stub';
import { LocationsSheet } from './LocationsSheet';
import { LocationsPanel } from './LocationsPanel';
import { INK, INK_OUTLINE, STUB_BUTTON } from './stubButtons';
import { GUESS_CONFIRM, GUESS_HINT, guessQuestion } from './placeStyles';

// How long a locked-in place stays printed on the stub before it covers again. The
// Spy's guess ends the round well before this; anyone else's stub goes back to normal.
const LOCKED_MS = 4000;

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
        className={`text-body font-semibold text-pretty min-[760px]:text-body-lg ${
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

// On a laptop, a place picked in the list beside the players is confirmed on your stub,
// the way a vote is. It says the same words to every player (the No Tell Rule), and it
// keeps the height of the covered stub it stands in for, so nothing beside it moves.
function GuessStub({ me, place, onCancel, onConfirm, confirmRef }) {
  const labelId = useId();
  const hintId = useId();
  return (
    <Stub labelledBy={labelId} name={me?.username}>
      <div className="flex min-h-[179px] flex-col">
        <p id={labelId} className="text-label uppercase text-ink-on-stock">
          Your guess
        </p>
        <p className="mt-1 text-title text-balance font-stretch-[66%]">{guessQuestion(place)}</p>
        <p id={hintId} className="mt-1 text-small font-bold text-ink-on-stock">
          {GUESS_HINT}
        </p>
        <div className="mt-auto grid grid-cols-[auto_minmax(0,1fr)] gap-2 pt-4">
          <button type="button" onClick={onCancel} className={`${STUB_BUTTON} ${INK_OUTLINE} whitespace-nowrap`}>
            Not yet
          </button>
          <button
            ref={confirmRef}
            type="button"
            aria-describedby={hintId}
            onClick={onConfirm}
            className={`${STUB_BUTTON} ${INK} whitespace-nowrap`}
          >
            {GUESS_CONFIRM}
          </button>
        </div>
      </div>
    </Stub>
  );
}

// After a confirm, your stub prints the place as locked in, for every player alike (the
// No Tell Rule): nothing says whether it was sent. The Spy's guess ends the round a beat
// later; anyone else's stub covers again after a few seconds. The printed field is the
// height of the covered one it stands in for, so nothing around it moves, and it's
// dotted, not navy, so it can't be mistaken for an uncovered secret.
function LockedStub({ me, place }) {
  const labelId = useId();
  return (
    <Stub labelledBy={labelId} name={me?.username}>
      <p id={labelId} className="text-label uppercase text-ink-on-stock">
        Your guess
      </p>
      <div
        role="status"
        className="mt-2 flex h-[7.75rem] flex-col justify-center rounded-control border-3 border-dotted border-ink px-4 min-[760px]:h-[9.75rem]"
      >
        <p className="text-title text-balance font-stretch-[66%]">{place}</p>
        <p className="mt-1.5 text-small font-bold text-ink-on-stock">Locked in.</p>
      </div>
    </Stub>
  );
}

export function Playing({ game }) {
  const { players, me, callVote, spyGuess } = game;
  const [sheet, setSheet] = useState({ open: false, instant: false });
  // The place picked in the list beside the players (laptops only), waiting on your stub.
  const [picked, setPicked] = useState(null);
  // The place just confirmed, printed on your stub for a few seconds. An object, so
  // locking in the same place twice starts the few seconds again.
  const [locked, setLocked] = useState(null);
  const confirmRef = useRef(null);
  const placeRef = useRef(null);
  const focusAfterRender = useFocusAfterRender();
  const myWantsVote = players.find((player) => player.id === me?.id)?.wants_vote ?? false;

  useEffect(() => {
    if (!locked) return undefined;
    const id = setTimeout(() => setLocked(null), LOCKED_MS);
    return () => clearTimeout(id);
  }, [locked]);

  // Everyone confirms the same way and sees the same "Locked in", so nobody's screen
  // gives a role away. Only the Spy's confirm sends anything; the server would refuse
  // anyone else's (spy_guess checks).
  const handleGuess = async (place) => {
    setSheet({ open: false, instant: false });
    setLocked({ place });
    // A guess that didn't go through isn't locked in: the room's error says why.
    if (me?.is_spy && !(await spyGuess(place))) setLocked(null);
  };

  // Picking only arms the stub; focus moves to its confirm, and Not yet brings it back.
  const pickPlace = (place, element) => {
    placeRef.current = element;
    focusAfterRender(confirmRef);
    setLocked(null);
    setPicked(place);
  };
  const cancelGuess = () => {
    focusAfterRender(placeRef);
    setPicked(null);
  };
  const confirmGuess = () => {
    const place = picked;
    focusAfterRender(placeRef);
    setPicked(null);
    handleGuess(place);
  };

  const actions = (
    // The two buttons share the column's width until 1024px. From there the Locations
    // list is open beside the players, so its button goes and Ask for a vote fills the
    // players' column.
    <div className="grid grid-cols-[1.4fr_1fr] gap-2.5 min-[1024px]:grid-cols-1">
      <button
        type="button"
        aria-pressed={myWantsVote}
        onClick={callVote}
        className={`press min-h-[54px] cursor-pointer rounded-control border-3 border-vote-print px-4 py-1.5 text-body-lg leading-[1.1] font-extrabold focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-focus ${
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
        className="press min-h-[54px] cursor-pointer rounded-control border-3 border-outline-quiet bg-transparent px-4 text-body-lg font-extrabold text-on-counter focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-focus min-[1024px]:hidden"
      >
        Locations
      </button>
    </div>
  );

  return (
    <RoomFrame
      game={game}
      status={<VoteStatus players={players} meId={me?.id} />}
      actions={actions}
      stub={
        picked ? (
          <GuessStub
            me={me}
            place={picked}
            onCancel={cancelGuess}
            onConfirm={confirmGuess}
            confirmRef={confirmRef}
          />
        ) : locked ? (
          <LockedStub me={me} place={locked.place} />
        ) : (
          <RoleCard me={me} />
        )
      }
      beside={<LocationsPanel picked={picked} onPick={pickPlace} />}
    >
      {/* No host controls mid-round: handing over host is a lobby decision, and a stray
          tap here would move the host mid-game. No points either: they only matter once
          the round is over, on the result. */}
      <div className="px-5 min-[760px]:px-0">
        <PlayerBoard players={players} meId={me?.id} showVoteRequests roster />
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
