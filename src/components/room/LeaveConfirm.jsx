import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Button } from '../Button';

/**
 * Asks before a player leaves mid-round. Leaving can't be undone, and a Spy who
 * leaves ends the round for everyone (leave_room, migration 0008). Every player
 * sees the same text, so the dialog never hints at who the Spy is.
 */
export function LeaveConfirm({ onStay, onLeave }) {
  const stayRef = useRef(null);

  // Start on the safe choice. Only on open: the room re-renders on every realtime
  // update, and refocusing then would pull focus off "Leave room".
  useEffect(() => {
    stayRef.current?.focus();
  }, []);

  // Escape backs out, like a click on the backdrop.
  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onStay();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onStay]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[60] bg-[#1c1e54]/70 backdrop-blur-sm flex items-center justify-center p-6"
      onClick={onStay}
    >
      <motion.div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="leave-title"
        aria-describedby="leave-body"
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        transition={{ type: 'spring', stiffness: 300, damping: 22 }}
        className="bg-white dark:bg-[#14163a] rounded-[32px] p-8 w-full max-w-[440px] shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id="leave-title" className="text-[24px] font-black tracking-[-0.5px] text-[#0d253d] dark:text-[#eef1fb] mb-3">
          Leave this round?
        </h2>
        <p id="leave-body" className="text-[#273951] dark:text-[#c3cbe2] font-medium mb-8">
          You'll leave the room and can't rejoin this round. If you're the Spy, the round ends
          and the other players win.
        </p>
        <div className="flex flex-col-reverse sm:flex-row gap-3">
          <Button variant="secondary" className="w-full" onClick={onLeave}>
            Leave room
          </Button>
          <Button ref={stayRef} variant="primary" className="w-full" onClick={onStay}>
            Stay
          </Button>
        </div>
      </motion.div>
    </motion.div>
  );
}
