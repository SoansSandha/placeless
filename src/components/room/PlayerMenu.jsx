import { useEffect, useId, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

/**
 * The host's "⋯" menu on a lobby row. Handing over host is rare and hard to undo
 * (only the new host can hand it back), so it sits behind a menu instead of a
 * button on every row.
 */
export function PlayerMenu({ playerName, onMakeHost }) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef(null);
  const triggerRef = useRef(null);
  const firstItemRef = useRef(null);
  const menuId = useId();

  // While open: a click outside or Escape closes it, and Escape hands focus back
  // to the trigger so keyboard users don't lose their place.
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
      <motion.button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={`Options for ${playerName}`}
        onClick={() => setOpen((isOpen) => !isOpen)}
        whileTap={{ scale: 0.95 }}
        transition={{ type: 'spring', stiffness: 300, damping: 15 }}
        className="w-9 h-9 rounded-full flex items-center justify-center text-[#64748d] dark:text-[#8b95b8] hover:bg-[#f6f9fc] dark:hover:bg-[#1c1e54] hover:text-[#533afd] dark:hover:text-[#b9b9f9] transition-colors cursor-pointer"
      >
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5" aria-hidden="true">
          <circle cx="5" cy="12" r="2" />
          <circle cx="12" cy="12" r="2" />
          <circle cx="19" cy="12" r="2" />
        </svg>
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.ul
            id={menuId}
            role="menu"
            aria-label={`Options for ${playerName}`}
            // Grows out of the trigger above it, not out of its own centre. A quick
            // spring with no bounce: a menu that wobbles or lingers feels slow.
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ type: 'spring', duration: 0.2, bounce: 0 }}
            className="absolute right-0 top-full mt-2 z-20 min-w-[170px] origin-top-right p-1.5 rounded-2xl bg-white dark:bg-[#14163a] border-2 border-[#e3e8ee] dark:border-[#2a2d5c] shadow-xl"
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
                className="w-full text-left px-4 py-2.5 rounded-full text-sm font-bold text-[#0d253d] dark:text-[#eef1fb] hover:bg-[#f6f9fc] dark:hover:bg-[#1c1e54] focus:bg-[#f6f9fc] dark:focus:bg-[#1c1e54] focus:outline-none cursor-pointer"
              >
                Make host
              </button>
            </li>
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
