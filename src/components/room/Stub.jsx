// Your ticket for the game: a coral stub that stays in one place while only what it
// holds changes (DESIGN.md → "Signature: the stub through the game"). On a phone the
// room frame docks it to the bottom of the screen, so it rounds only its top corners;
// from 760px it stands on its own, with a ticket's notches where its tear line meets
// the edges.
//
// `className` places it (margins, width); the stub itself decides how it looks.
// `tone` is its paper: coral is yours, yellow is the vote while you pick and confirm.

// The ticket number in the stub's foot: six digits from the player's public row id,
// so it stays the same all game and reveals nothing.
function serialFor(rowId) {
  if (!rowId) return null;
  const number = parseInt(rowId.replace(/-/g, '').slice(0, 8), 16) % 1_000_000;
  return String(number).padStart(6, '0');
}

export function Stub({ labelledBy, name, playerId, tone = 'coral', className = '', children }) {
  const serial = serialFor(playerId);
  const paper = tone === 'yellow' ? 'bg-yellow' : 'bg-coral';
  return (
    // A mask clips box-shadow, so the notched stub casts its shadow from this wrapper.
    <section
      aria-labelledby={labelledBy}
      className={`font-archivo min-[760px]:drop-shadow-stub ${className}`}
    >
      <div className={`relative rounded-t-ticket transition-colors duration-200 ${paper} px-5 pt-[30px] pb-[calc(16px+env(safe-area-inset-bottom,0px))] text-ink shadow-docked [--notch-at:15px] min-[760px]:notch-x min-[760px]:rounded-ticket min-[760px]:pt-8 min-[760px]:pb-4 min-[760px]:shadow-none`}>
        {/* The tear line: punched holes that show the counter behind the paper. */}
        <span
          aria-hidden="true"
          className="perforation-x holes-counter absolute inset-x-[22px] top-[9px] h-3 [--hole-pitch:18px] min-[760px]:inset-x-5"
        />
        {children}
        <div className="mt-3 flex items-baseline justify-between gap-4 text-ink-on-stock">
          <span className="min-w-0 truncate text-small font-bold">{name}</span>
          {serial && (
            <span className="shrink-0 text-serial font-stretch-[70%] tabular-nums">No {serial}</span>
          )}
        </div>
      </div>
    </section>
  );
}
