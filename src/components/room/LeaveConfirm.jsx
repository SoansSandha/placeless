import { useEffect, useId, useRef } from 'react';

// Staying is the default: the one strong outline, where focus starts. Leaving, which
// can't be undone, is a quiet underlined word beside it, so a hurried tap lands on Stay.
const STAY_BUTTON =
  'press min-h-[54px] w-full cursor-pointer rounded-control border-3 border-on-counter px-7 text-body-lg font-extrabold text-on-counter hover:bg-row-hover focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-focus min-[760px]:w-auto min-[760px]:min-w-[160px]';
const LEAVE_BUTTON =
  'press min-h-12 cursor-pointer self-center rounded-control px-3 text-body font-bold text-quiet underline underline-offset-4 hover:text-on-counter focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-focus';

/**
 * Asks before a player leaves mid-round. Leaving can't be undone, and a Spy who
 * leaves ends the round for everyone (leave_room, migration 0013). Every player
 * sees the same text, so the dialog never hints at who the Spy is.
 *
 * It's open while it's mounted. On a phone it rises from the bottom as a sheet; from
 * 760px it's a small centred window. `instant` means it was opened from the keyboard, so
 * it appears without motion (nothing animates on a keyboard action).
 */
export function LeaveConfirm({ instant = false, onStay, onLeave }) {
  const dialogRef = useRef(null);
  const stayRef = useRef(null);
  const titleId = useId();
  const bodyId = useId();

  // The native dialog does the modal work: the backdrop, Escape, keeping focus inside
  // and handing it back to Leave when it closes. It starts on the safe choice. Only on
  // open: the room re-renders on every realtime update, and refocusing then would pull
  // focus off "Leave room".
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
    stayRef.current?.focus();
  }, []);

  // The page behind a modal shouldn't scroll under the finger.
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('overflow-hidden');
    return () => root.classList.remove('overflow-hidden');
  }, []);

  const opening = instant
    ? ''
    : 'motion-safe:animate-sheet-in motion-safe:min-[760px]:animate-window-in motion-reduce:animate-fade-in backdrop:animate-fade-in';

  return (
    <dialog
      ref={dialogRef}
      role="alertdialog"
      aria-labelledby={titleId}
      aria-describedby={bodyId}
      // Every way of staying (Stay, Escape, the backdrop) closes the dialog first, so
      // focus goes back to Leave, and ends here.
      onClose={onStay}
      // The dialog itself is only hit outside its content: that's a tap on the backdrop.
      onClick={(event) => {
        if (event.target === event.currentTarget) dialogRef.current?.close();
      }}
      className={`mx-auto mt-auto mb-0 w-full max-w-[480px] rounded-t-ticket border-0 bg-counter p-0 font-archivo text-on-counter backdrop:bg-backdrop min-[760px]:m-auto min-[760px]:w-[calc(100%-64px)] min-[760px]:max-w-[460px] min-[760px]:rounded-ticket ${opening}`}
    >
      <div className="px-5 pt-7 pb-[calc(20px+env(safe-area-inset-bottom,0px))] min-[760px]:px-8 min-[760px]:pt-8 min-[760px]:pb-8">
        <h2 id={titleId} className="text-title font-stretch-[66%] text-balance">
          Leave this round?
        </h2>
        <p id={bodyId} className="mt-3 text-body text-pretty text-quiet">
          You’ll leave the room and can’t rejoin until the host starts a new game. If you’re the Spy, the round
          ends and the other players win.
        </p>
        {/* Stacked on a phone with Stay nearest the thumb; on one line from 760px, Stay at
            the end. */}
        <div className="mt-6 flex flex-col gap-2 min-[760px]:mt-7 min-[760px]:flex-row min-[760px]:items-center min-[760px]:justify-end min-[760px]:gap-5">
          <button type="button" onClick={onLeave} className={LEAVE_BUTTON}>
            Leave room
          </button>
          <button ref={stayRef} type="button" onClick={() => dialogRef.current?.close()} className={STAY_BUTTON}>
            Stay
          </button>
        </div>
      </div>
    </dialog>
  );
}
