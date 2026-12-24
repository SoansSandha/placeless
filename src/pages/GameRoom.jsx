import { useCallback, useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useGameRoom } from '../hooks/useGameRoom';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { RoomBar } from '../components/room/RoomBar';
import { RoomLoading } from '../components/room/RoomLoading';
import { Lobby } from '../components/room/Lobby';
import { Playing } from '../components/room/Playing';
import { Voting } from '../components/room/Voting';
import { Results } from '../components/room/Results';
import { LeaveConfirm } from '../components/room/LeaveConfirm';
import { CodeStub } from '../components/CodeStub';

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
  // Opened from the keyboard, the dialog appears without motion.
  const [leaveByKeyboard, setLeaveByKeyboard] = useState(false);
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

  const handleLeave = (event) => {
    if (!midRound) {
      leaveRoom();
      return;
    }
    setLeaveByKeyboard(event.detail === 0);
    setLeaveAskedFor(room.started_at);
  };

  // The same view the route shows while this page's file downloads, so nothing moves
  // when the page takes over.
  if (loading) return <RoomLoading />;

  return (
    // overflow-x-clip, not -hidden: hidden makes this a scroll container, and the stub
    // docked to the bottom of a phone screen would stick to it instead of the screen.
    // RoomLoading draws this page and the bar too: keep the two in step.
    <div className="flex min-h-dvh flex-col overflow-x-clip bg-counter text-on-counter">
      <RoomBar game={game} onLeave={handleLeave} />

      {/* A column that fills the screen, so the frame can dock your stub to the bottom
          of a phone with no gap under it. Phases switch in place, with no slide: your
          stub stays put and only what it holds changes. */}
      <main className="flex flex-grow flex-col">
        {closed && (
          // The 404 page's lone stub: a mistyped code is the likelier cause, so the page
          // asks for the code first and explains closing after.
          <div className="mx-auto w-full max-w-[440px] px-5 pt-6 pb-20 font-archivo min-[760px]:pt-10">
            <h1 className="text-headline font-stretch-[66%] text-balance">Check the code</h1>
            {/* The closing rules: leave_room deletes a room when its last player leaves, and
                the hourly cleanup (0011) one that has been idle for 1 to 4 hours with nobody
                in it. */}
            <p className="mt-4 text-body-lg font-medium text-pretty text-quiet">
              There’s no room {code?.toUpperCase()} right now. Rooms close when their last player leaves, or
              after an hour or more with nobody there.
            </p>
            <CodeStub idPrefix="closed-code" className="mt-8" />
            {/* The counter carries outline buttons only; filled ones sit on paper. */}
            <Link
              to="/play"
              className="press mt-8 inline-flex h-[54px] items-center justify-center rounded-control border-3 border-outline-quiet px-7 text-body-lg font-extrabold text-on-counter focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-focus"
            >
              Create a new room
            </Link>
          </div>
        )}

        {!loading && !closed && (
          <>
            {phase === 'lobby' && <Lobby game={game} />}
            {phase === 'playing' && <Playing game={game} />}
            {phase === 'voting' && <Voting game={game} />}
            {phase === 'ended' && <Results game={game} />}
          </>
        )}
      </main>

      {/* A round that ends while the dialog is open closes it: there's nothing left to confirm. */}
      {confirmingLeave && (
        <LeaveConfirm
          instant={leaveByKeyboard}
          onStay={stay}
          onLeave={() => {
            stay();
            leaveRoom();
          }}
        />
      )}
    </div>
  );
}
