import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { RoomFrame } from './RoomFrame';
import { PlayerBoard } from './PlayerBoard';
import { Stub } from './Stub';
import { DISABLED, INK, INK_OUTLINE, STUB_BUTTON } from './stubButtons';

// Same rule as the server (0008): for the first 30 seconds of a vote, players who
// are away are still waited for. After that, only players who are here count.
const AWAY_GRACE_MS = 30 * 1000;

// Outline buttons on the counter (filled buttons only sit on paper). The vote's own
// button prints in the vote's colour.
const COUNTER_BUTTON =
  'press min-h-12 cursor-pointer rounded-control border-3 bg-transparent px-5 text-body-lg leading-[1.1] font-extrabold focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-focus';
const QUIET = 'border-outline-quiet text-on-counter';
const VOTE = 'border-vote-print text-vote-print';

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

// A step that swaps the buttons under the player's focus moves focus to where the next
// step is, once that step has rendered.
function useFocusAfterRender() {
  const pending = useRef(null);
  useEffect(() => {
    const element = pending.current?.current;
    pending.current = null;
    if (element?.isConnected) element.focus({ preventScroll: true });
  });
  return useCallback((ref) => {
    pending.current = ref;
  }, []);
}

// The host can close a vote that is stuck on someone who stopped playing. Closing it
// can't be undone, so it is two steps, like every consequential choice.
function HostClose({ onClose }) {
  const [armed, setArmed] = useState(false);
  const [closing, setClosing] = useState(false);
  const openRef = useRef(null);
  const notYetRef = useRef(null);
  const lineId = useId();
  const focusAfterRender = useFocusAfterRender();

  const arm = () => {
    focusAfterRender(notYetRef);
    setArmed(true);
  };
  const disarm = () => {
    focusAfterRender(openRef);
    setArmed(false);
  };
  const close = async () => {
    setClosing(true);
    if (!(await onClose())) setClosing(false);
  };

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      {armed ? (
        <div className="flex gap-2.5">
          <button
            ref={notYetRef}
            type="button"
            aria-describedby={lineId}
            onClick={disarm}
            className={`${COUNTER_BUTTON} ${QUIET}`}
          >
            Not yet
          </button>
          <button
            type="button"
            aria-describedby={lineId}
            aria-disabled={closing}
            onClick={closing ? undefined : close}
            className={`${COUNTER_BUTTON} ${VOTE}`}
          >
            {closing ? 'Closing…' : 'Close the vote'}
          </button>
        </div>
      ) : (
        <button ref={openRef} type="button" onClick={arm} className={`${COUNTER_BUTTON} ${QUIET}`}>
          Close the vote now
        </button>
      )}
      {/* One short line either way, so arming it doesn't push the board down. The count
          is printed just above. */}
      <p id={lineId} className="text-small text-quiet">
        {armed ? 'Anyone who hasn’t voted won’t count.' : 'For when someone has stopped playing.'}
      </p>
    </div>
  );
}

// Your stub in a vote: yellow while you pick and confirm, coral once your vote is in.
// The Spy's stub is the same, word for word.
function VoteStub({ me, picked, votedName, onCancel, onConfirm, confirmRef, votedRef }) {
  const labelId = useId();
  const hintId = useId();

  if (votedName) {
    return (
      <Stub labelledBy={labelId} name={me?.username} playerId={me?.id}>
        {/* Focus lands here once the vote is sent, so a screen reader hears who it was for. */}
        <div ref={votedRef} tabIndex={-1} className="outline-none">
          <p id={labelId} className="text-label uppercase text-ink-on-stock">
            You voted for
          </p>
          <p className="mt-1 truncate text-title font-stretch-[66%]">{votedName}</p>
        </div>
        <p className="mt-2 text-small font-bold text-ink-on-stock">
          Everyone’s votes are shown when the vote closes.
        </p>
      </Stub>
    );
  }

  const armed = Boolean(picked);
  return (
    <Stub tone="yellow" labelledBy={labelId} name={me?.username} playerId={me?.id}>
      <p id={labelId} className="text-label uppercase text-ink-on-stock">
        Your vote
      </p>
      {/* One line in every state, so the stub never grows over the board while you pick. */}
      <p className="mt-1 flex min-w-0 text-title font-stretch-[66%]">
        {armed ? (
          <>
            <span className="shrink-0 whitespace-pre">Vote for </span>
            <span className="truncate">{picked.username}</span>
            <span className="shrink-0">?</span>
          </>
        ) : (
          'Pick a player'
        )}
      </p>
      <p id={hintId} className="mt-1 text-small font-bold text-ink-on-stock">
        {armed ? 'You can’t change it after.' : 'The one you think is the Spy.'}
      </p>
      <div className="mt-4 grid grid-cols-[auto_minmax(0,1fr)] gap-2.5 min-[760px]:gap-2">
        {armed && (
          <button type="button" onClick={onCancel} className={`${STUB_BUTTON} ${INK_OUTLINE} whitespace-nowrap`}>
            Not yet
          </button>
        )}
        {/* aria-disabled, not disabled: focus can rest here and hear what to do first. */}
        <button
          ref={confirmRef}
          type="button"
          aria-disabled={!armed}
          aria-describedby={hintId}
          onClick={armed ? onConfirm : undefined}
          className={`${STUB_BUTTON} flex min-w-0 items-center justify-center ${armed ? INK : `col-span-2 ${DISABLED}`}`}
        >
          {armed ? (
            <>
              <span className="shrink-0 whitespace-pre">Vote for </span>
              <span className="truncate">{picked.username}</span>
            </>
          ) : (
            'Vote'
          )}
        </button>
      </div>
    </Stub>
  );
}

export function Voting({ game }) {
  const { players, me, myVote, room, castVote, skipVote, clockOffset } = game;
  // Picking a row only arms your stub; nothing is sent until you confirm there.
  const [pickedId, setPickedId] = useState(null);
  // The vote you just sent, shown at once while the server records it.
  const [sentId, setSentId] = useState(null);
  const confirmRef = useRef(null);
  const votedRef = useRef(null);
  const lastRowRef = useRef(null);
  const focusAfterRender = useFocusAfterRender();

  const votedId = myVote ?? sentId;
  const voted = votedId !== null;
  // A player who leaves mid-vote can't be voted for, so their pick lapses.
  const picked = voted ? null : (players.find((player) => player.id === pickedId) ?? null);
  const votedName = voted
    ? (players.find((player) => player.id === votedId)?.username ?? 'a player who left')
    : null;

  // Only the count is readable while the vote is open (0009), not who voted. The vote
  // waits for everyone, minus away players once the grace period is over; the server
  // also counts an away player who already voted, so it waits for at least votesCast.
  const votesCast = room.votes_cast ?? 0;
  const graceOver = useAwayGraceOver(room.voting_started_at, clockOffset);
  const present = players.filter((player) => !player.is_away || !graceOver).length;
  const expected = Math.max(present, votesCast);
  const anyoneAway = players.some((player) => player.is_away);

  const pick = (playerId, event) => {
    lastRowRef.current = event.currentTarget;
    focusAfterRender(confirmRef);
    setPickedId(playerId);
  };
  const cancel = () => {
    focusAfterRender(lastRowRef);
    setPickedId(null);
  };
  const confirm = async () => {
    const accusedId = picked.id;
    focusAfterRender(votedRef);
    setSentId(accusedId);
    if (!(await castVote(accusedId))) {
      // Not recorded: back to the confirm, with the room's error above.
      focusAfterRender(confirmRef);
      setSentId(null);
    }
  };

  const status = (
    <div>
      {/* The vote is live, so its count prints in the vote's colour: yellow by night,
          ink on a yellow label by day. */}
      <p
        aria-live="polite"
        className="-ml-2 inline-block rounded-control bg-yellow px-2 py-[3px] text-body font-semibold text-vote-print dark:ml-0 dark:bg-transparent dark:p-0 min-[760px]:text-[18px]"
      >
        {votesCast} of {expected} {votesCast === 1 ? 'has' : 'have'} voted
      </p>
      <p className="mt-1.5 max-w-[62ch] text-small text-quiet">
        The vote closes when everyone has voted or the time runs out.
        {anyoneAway &&
          (graceOver ? ' It isn’t waiting for away players.' : ' After 30 seconds it stops waiting for away players.')}
      </p>
    </div>
  );

  return (
    <RoomFrame
      game={game}
      status={status}
      stub={
        <VoteStub
          me={me}
          picked={picked}
          votedName={votedName}
          onCancel={cancel}
          onConfirm={confirm}
          confirmRef={confirmRef}
          votedRef={votedRef}
        />
      }
    >
      <div className="px-4 min-[760px]:px-0">
        <PlayerBoard
          players={players}
          meId={me?.id}
          onPick={voted ? null : pick}
          pickedId={picked?.id ?? null}
          votedForId={votedId}
        />
      </div>
      {/* Rarely needed, so it comes after the players rather than above them. */}
      {me?.is_host && (
        <div className="px-5 pt-6 min-[760px]:px-0">
          <HostClose onClose={skipVote} />
        </div>
      )}
    </RoomFrame>
  );
}
