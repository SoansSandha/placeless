import { useCallback, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Button, ButtonLink } from '../components/Button';
import { ThemeToggle } from '../components/ThemeToggle';
import { useGameRoom } from '../hooks/useGameRoom';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import logo from '../assets/logo.svg';
import { Lobby } from '../components/room/Lobby';
import { Playing } from '../components/room/Playing';
import { Voting } from '../components/room/Voting';
import { Results } from '../components/room/Results';
import { LeaveConfirm } from '../components/room/LeaveConfirm';

export default function GameRoom() {
  const { code } = useParams();
  const game = useGameRoom(code);
  const { room, me, phase, loading, actionError, leaveRoom } = game;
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
    <div className="min-h-screen bg-white dark:bg-[#0b0d22] overflow-x-hidden flex flex-col">
      {/* Same floating-pill chrome as the marketing Navbar, but with room actions. */}
      <nav className="fixed top-4 left-4 right-4 z-50 px-4 sm:px-8 py-3 sm:py-4 flex items-center justify-between gap-3 max-w-[1200px] mx-auto bg-white/80 dark:bg-[#14163a]/80 backdrop-blur-[16px] border border-white/40 dark:border-white/10 rounded-[28px] shadow-xl">
        <Link to="/" className="flex items-center gap-2 shrink-0 text-[20px] sm:text-[24px] font-bold tracking-[-0.5px] text-[#0d253d] dark:text-[#eef1fb]">
          <img src={logo} alt="" className="h-8 w-8 shrink-0" />
          <span>Placeless<span className="text-[#533afd]">.</span></span>
        </Link>
        <div className="flex items-center gap-3 sm:gap-4">
          {room && me && (
            <>
              <span className="tnum text-sm font-bold tracking-[2px] text-[#64748d] dark:text-[#8b95b8] hidden sm:inline">
                {room.room_code}
              </span>
              <Button variant="ghost" className="px-5 py-2 text-sm max-sm:px-4!" onClick={handleLeave}>
                Leave
              </Button>
            </>
          )}
          <ThemeToggle />
        </div>
      </nav>

      <main className="flex-grow flex items-center justify-center px-6 pt-[120px] pb-[80px]">
        <div className="w-full">
          {loading && (
            <p className="text-center text-[#64748d] dark:text-[#8b95b8] font-bold">Loading room…</p>
          )}

          {closed && (
            <div className="text-center max-w-[420px] mx-auto">
              <h1 className="text-[32px] font-black tracking-[-1px] text-[#0d253d] dark:text-[#eef1fb] mb-3">
                This room doesn't exist or has closed
              </h1>
              <p className="text-[#64748d] dark:text-[#8b95b8] font-medium mb-8">
                Check the code with whoever invited you, or start a fresh room.
              </p>
              <ButtonLink to="/play" variant="primary" className="px-8 py-4 text-lg">
                Back to Play
              </ButtonLink>
            </div>
          )}

          {!loading && !closed && (
            <>
              <AnimatePresence mode="wait">
                <motion.div
                  key={phase}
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

              {actionError && (
                <p role="alert" className="mt-6 text-center text-[#ea2261] font-bold">{actionError}</p>
              )}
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
