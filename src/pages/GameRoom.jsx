import { useCallback, useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { useGameRoom } from '../hooks/useGameRoom';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { RoomBar } from '../components/room/RoomBar';
import { RoomFrame } from '../components/room/RoomFrame';
import { Lobby } from '../components/room/Lobby';
import { Playing } from '../components/room/Playing';
import { Voting } from '../components/room/Voting';
import { Results } from '../components/room/Results';
import { LeaveConfirm } from '../components/room/LeaveConfirm';

// Classes the room puts on <html> and <body> while it's open: the counter runs edge to
// edge under the notch and the home indicator, and a pull past the top doesn't reload
// the page (and drop you out of the round).
const ROOT_CLASSES = ['bg-counter', 'overscroll-none'];
const BODY_CLASSES = ['bg-counter'];

export default function GameRoom() {
  const { code } = useParams();
  const game = useGameRoom(code);
  const { room, phase, loading, leaveRoom } = game;
  // The round (its started_at) the Leave dialog was opened in. Keyed to the round
  // so a dialog left open when that round ends doesn't come back in the next one.
  const [leaveAskedFor, setLeaveAskedFor] = useState(null);
  const stay = useCallback(() => setLeaveAskedFor(null), []);

  useDocumentTitle(code ? `Room ${code.toUpperCase()} · Placeless` : 'Room · Placeless');

  useEffect(() => {
    const root = document.documentElement;
    root.classList.add(...ROOT_CLASSES);
    document.body.classList.add(...BODY_CLASSES);
    return () => {
      root.classList.remove(...ROOT_CLASSES);
      document.body.classList.remove(...BODY_CLASSES);
    };
  }, []);

  // The client can't tell a code that never existed from a room the cleanup job
  // already deleted, so the closed screen covers both.
  const closed = !loading && !room;
  // Leaving mid-round can't be undone and can end the round, so it asks first.
  const midRound = phase === 'playing' || phase === 'voting';
  const confirmingLeave = midRound && leaveAskedFor !== null && leaveAskedFor === room?.started_at;

  const handleLeave = () => {
    if (midRound) setLeaveAskedFor(room.started_at);
    else leaveRoom();
  };

  return (
    // overflow-x-clip, not -hidden: hidden makes this a scroll container, and the stub
    // docked to the bottom of a phone screen would stick to it instead of the screen.
    <div className="flex min-h-dvh flex-col overflow-x-clip bg-counter text-on-counter">
      <RoomBar game={game} onLeave={handleLeave} />

      {/* A column that fills the screen, so the frame can dock your stub to the bottom
          of a phone with no gap under it. Phases switch in place, with no slide: your
          stub stays put and only what it holds changes. */}
      <main className="flex flex-grow flex-col">
        {loading && (
          <p className="px-6 pt-6 text-center font-archivo text-body text-quiet min-[760px]:pt-10">
            Loading room…
          </p>
        )}

        {closed && (
          <div className="mx-auto max-w-[420px] px-6 pt-6 pb-20 text-center font-archivo min-[760px]:pt-10">
            <h2 className="text-title font-stretch-[66%] text-balance">
              This room doesn't exist or has closed
            </h2>
            <p className="mt-3 text-body text-quiet">
              Check the code with whoever invited you, or start a fresh room.
            </p>
            {/* The counter carries outline buttons only; filled ones sit on paper. */}
            <Link
              to="/play"
              className="press mt-8 inline-flex h-[54px] items-center justify-center rounded-control border-3 border-outline-quiet px-7 text-body-lg font-extrabold text-on-counter focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-focus"
            >
              Back to Play
            </Link>
          </div>
        )}

        {!loading && !closed && (
          <>
            {phase === 'playing' && <Playing game={game} />}
            {/* The lobby, the vote and the result keep their current look inside the
                frame until their own tasks (3.2, 3.6, 3.7) rebuild them. */}
            {phase !== 'playing' && (
              <RoomFrame game={game}>
                <div className="px-6 pt-3 min-[760px]:px-0 min-[760px]:pt-10">
                  {phase === 'lobby' && <Lobby game={game} />}
                  {phase === 'voting' && <Voting game={game} />}
                  {phase === 'ended' && <Results game={game} />}
                </div>
              </RoomFrame>
            )}
          </>
        )}
      </main>

      <AnimatePresence>
        {/* A round that ends while the dialog is open closes it: there's nothing left to confirm. */}
        {confirmingLeave && (
          <LeaveConfirm
            onStay={stay}
            onLeave={() => {
              stay();
              leaveRoom();
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
