import { useCallback, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useGameRoom } from '../hooks/useGameRoom';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { RoomBar } from '../components/room/RoomBar';
import { Lobby } from '../components/room/Lobby';
import { Playing } from '../components/room/Playing';
import { Voting } from '../components/room/Voting';
import { Results } from '../components/room/Results';
import { LeaveConfirm } from '../components/room/LeaveConfirm';

export default function GameRoom() {
  const { code } = useParams();
  const game = useGameRoom(code);
  const { room, phase, loading, actionError, leaveRoom } = game;
  // The round (its started_at) the Leave dialog was opened in. Keyed to the round
  // so a dialog left open when that round ends doesn't come back in the next one.
  const [leaveAskedFor, setLeaveAskedFor] = useState(null);
  const stay = useCallback(() => setLeaveAskedFor(null), []);

  useDocumentTitle(code ? `Room ${code.toUpperCase()} · Placeless` : 'Room · Placeless');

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
    <div className="flex min-h-screen flex-col overflow-x-clip bg-counter text-on-counter">
      <RoomBar game={game} onLeave={handleLeave} />

      {/* A column that fills the screen, so the round can push your stub to the bottom.
          On a phone the stub is the last thing on the page, with no gap under it. */}
      <main
        className={`flex flex-grow flex-col px-6 pt-6 min-[760px]:pt-10 ${
          phase === 'playing' ? 'min-[760px]:pb-20' : 'pb-20'
        }`}
      >
        <div className="flex w-full flex-grow flex-col">
          {loading && (
            <p className="text-center font-archivo text-body text-quiet">Loading room…</p>
          )}

          {closed && (
            <div className="mx-auto max-w-[420px] text-center font-archivo">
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
              {/* A notice, not coral: coral means you and your secret. It sits under the
                  room bar, where it's seen without scrolling past your docked stub. */}
              {actionError && (
                <p
                  role="alert"
                  className="mx-auto mb-6 w-full max-w-[560px] rounded-control bg-row px-4 py-3 font-archivo text-body font-bold text-on-counter"
                >
                  {actionError}
                </p>
              )}

              <AnimatePresence mode="wait">
                <motion.div
                  key={phase}
                  className="flex flex-grow flex-col"
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -16 }}
                  transition={{ duration: 0.4, ease: 'circOut' }}
                >
                  {phase === 'lobby' && <Lobby game={game} />}
                  {phase === 'playing' && <Playing game={game} />}
                  {phase === 'voting' && <Voting game={game} />}
                  {phase === 'ended' && <Results game={game} />}
                </motion.div>
              </AnimatePresence>
            </>
          )}
        </div>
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
