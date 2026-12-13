import { useEffect, useId, useRef, useState } from 'react';

/**
 * The host's menu on a lobby row (DESIGN.md → "Row menu"). Handing over host is rare
 * and hard to undo (only the new host can hand it back), so it sits behind a menu
 * instead of a button on every row. A flat panel on the counter: it appears at once
 * under its button and closes on Escape, on a pick, or on a tap outside.
 */
export function PlayerMenu({ playerName, onMakeHost }) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef(null);
  const triggerRef = useRef(null);
  const firstItemRef = useRef(null);
  const menuId = useId();

  // While open: a tap outside or Escape closes it, and Escape hands focus back to the
  // button so keyboard users don't lose their place.
  useEffect(() => {
    if (!open) return undefined;
    firstItemRef.current?.focus();
    const onPointerDown = (event) => {
      if (!wrapperRef.current?.contains(event.target)) setOpen(false);
    };
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div ref={wrapperRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={`Options for ${playerName}`}
        onClick={() => setOpen((isOpen) => !isOpen)}
        className="press -my-1 -mr-2 grid h-12 w-12 min-[760px]:-mt-3 cursor-pointer place-items-center rounded-control text-quiet hover:bg-row-hover hover:text-on-counter focus-visible:outline-3 focus-visible:outline-offset-[-3px] focus-visible:outline-focus"
      >
        <svg viewBox="0 0 24 24" fill="currentColor" className="h-6 w-6" aria-hidden="true">
          <circle cx="5" cy="12" r="2" />
          <circle cx="12" cy="12" r="2" />
          <circle cx="19" cy="12" r="2" />
        </svg>
      </button>

      {open && (
        <ul
          id={menuId}
          role="menu"
          aria-label={`Options for ${playerName}`}
          className="absolute top-full right-0 z-20 mt-1 min-w-[180px] rounded-control border-3 border-outline-quiet bg-row p-1"
        >
          <li role="none">
            <button
              ref={firstItemRef}
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onMakeHost();
              }}
              className="flex min-h-12 w-full cursor-pointer items-center rounded-control px-4 text-left text-body-lg text-on-counter hover:bg-row-hover focus:bg-row-hover focus-visible:outline-3 focus-visible:outline-offset-[-3px] focus-visible:outline-focus"
            >
              Make host
            </button>
          </li>
        </ul>
      )}
    </div>
  );
}
