import { useEffect, useState } from 'react';
import { Timer } from './Timer';

// The server closes a vote five minutes after it opens (expire_vote, migration 0003).
const VOTE_MINUTES = 5;

// A drop shorter than this is a blip: the round line says "Reconnecting…" at once,
// and the notice with Reload waits this long before it appears.
const NOTICE_AFTER_MS = 10000;

function roundLine(room, phase) {
  if (!room || phase === 'lobby') return '';
  const round = `Round ${room.current_round} of ${room.round_count}`;
  return phase === 'voting' ? `${round} · Voting` : round;
}

/**
 * The first line of every game-room screen: the wordmark, and Leave on its own at the
 * right so it isn't pressed by mistake. The room, round and timer are in RoomHead,
 * which sits in the frame's main column.
 */
export function RoomBar({ game, onLeave }) {
  const { room, me } = game;

  return (
    <header className="mx-auto w-full max-w-[480px] px-5 font-archivo min-[760px]:max-w-[1240px] min-[760px]:px-7 min-[1100px]:px-10">
      <div className="flex min-h-12 items-center justify-between pt-1.5 min-[760px]:pt-2.5">
        {/* Not a link: a stray tap on it mid-round would drop you out of the game
            without the Leave confirm. */}
        <span className="text-[18px] font-extrabold font-stretch-[75%]">Placeless</span>
        {room && me && (
          <button
            type="button"
            onClick={onLeave}
            className="press -mr-3 min-h-12 cursor-pointer rounded-control px-3 text-body font-semibold text-quiet underline-offset-4 hover:underline focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-focus"
          >
            Leave
          </button>
        )}
      </div>
    </header>
  );
}

/**
 * The room, the round and the timer, at the top of the frame's main column. The
 * connection only shows when it fails.
 */
export function RoomHead({ game, className = '' }) {
  const { roomCode, room, phase, connection, expireTimer, expireVote, clockOffset } = game;
  const reconnecting = connection.status === 'lost';
  const line = roundLine(room, phase);

  return (
    <div className={className}>
      {/* The timer drops under the room's name only when larger text leaves no room
          beside it. */}
      <div
        className={`flex flex-wrap items-end justify-between gap-x-4 pt-2 min-[760px]:pt-4 min-[760px]:pb-0 ${
          phase === 'lobby' ? 'pb-1.5' : 'pb-3'
        }`}
      >
        <div className="min-w-0">
          {/* In the lobby the code is printed once, big, on your stub. */}
          <h1
            className={`whitespace-nowrap ${
              phase === 'lobby'
                ? 'text-title font-stretch-[66%]'
                : 'text-value font-stretch-[75%] max-[360px]:text-[22px] min-[760px]:text-title min-[760px]:font-stretch-[66%]'
            }`}
          >
            {phase === 'lobby' ? 'In the lobby' : `Room ${roomCode}`}
          </h1>
          {/* min-h keeps the head from jumping when the room loads. The lobby has no round,
              so its head skips the line unless the connection drops. */}
          {(phase !== 'lobby' || reconnecting) && (
            <p className="mt-1 min-h-[1lh] text-small text-quiet">
              {line}
              {reconnecting && (line ? ' · Reconnecting…' : 'Reconnecting…')}
            </p>
          )}
        </div>

        {/* Keyed to the start time so a new round or vote starts a fresh countdown. */}
        {phase === 'playing' && room?.started_at && (
          <Timer
            key={room.started_at}
            startedAt={room.started_at}
            durationMinutes={room.timer_duration}
            onExpire={expireTimer}
            offsetMs={clockOffset}
          />
        )}
        {phase === 'voting' && room?.voting_started_at && (
          <Timer
            key={room.voting_started_at}
            startedAt={room.voting_started_at}
            durationMinutes={VOTE_MINUTES}
            onExpire={expireVote}
            offsetMs={clockOffset}
          />
        )}
      </div>

      <ConnectionNotice connection={connection} />
    </div>
  );
}

function ConnectionNotice({ connection }) {
  // The outage (its start time) the notice is showing for. A new outage starts a
  // fresh 10 seconds; coming back hides it.
  const [shownFor, setShownFor] = useState(null);
  const down = connection.status !== 'live';

  useEffect(() => {
    if (!down) return undefined;
    const wait = Math.max(0, connection.since + NOTICE_AFTER_MS - Date.now());
    const id = setTimeout(() => setShownFor(connection.since), wait);
    return () => clearTimeout(id);
  }, [down, connection.since]);

  if (!down || shownFor !== connection.since) return null;

  return (
    <div
      role="alert"
      className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-control bg-row px-4 py-3 text-body text-on-counter min-[760px]:mt-5"
    >
      <p className="min-w-0 flex-1 basis-56">
        <strong className="font-bold">Couldn't reach the room.</strong> Still trying. Reload
        if it doesn't come back.
      </p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="press h-12 cursor-pointer rounded-control border-3 border-outline-quiet px-5 text-body-lg font-extrabold text-on-counter focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-focus"
      >
        Reload
      </button>
    </div>
  );
}
