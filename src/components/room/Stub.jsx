// Your ticket for the game: a coral stub that stays in one place while only what it
// holds changes (DESIGN.md → "Signature: the stub through the game"). On a phone the
// room frame docks it to the bottom of the screen, so it rounds only its top corners;
// from 760px it stands on its own, with a ticket's notches where its tear line meets
// the edges.
//
// `className` places it (margins, width); the stub itself decides how it looks.
// `tone` is its paper: coral is yours, yellow is the vote, from your pick to the vote you
// sent.
// `sample` shows it outside the game (the homepage's sample round): it stands on its
// own at every width, never docked, and isn't a landmark.

const DOCKED =
  'rounded-t-ticket pt-[30px] pb-[calc(16px+env(safe-area-inset-bottom,0px))] shadow-docked min-[760px]:notch-x min-[760px]:rounded-ticket min-[760px]:pt-8 min-[760px]:pb-4 min-[760px]:shadow-none';
const STANDING = 'notch-x rounded-ticket pt-8 pb-4';

export function Stub({ labelledBy, name, tone = 'coral', sample = false, className = '', children }) {
  const paper = tone === 'yellow' ? 'bg-yellow' : 'bg-coral';
  const Frame = sample ? 'div' : 'section';
  return (
    // A mask clips box-shadow, so the notched stub casts its shadow from this wrapper.
    <Frame
      aria-labelledby={sample ? undefined : labelledBy}
      className={`font-archivo ${sample ? 'drop-shadow-stub' : 'min-[760px]:drop-shadow-stub'} ${className}`}
    >
      <div className={`relative transition-colors duration-200 ${paper} px-5 text-ink [--notch-at:15px] ${sample ? STANDING : DOCKED}`}>
        {/* The tear line: punched holes that show the counter behind the paper. */}
        <span
          aria-hidden="true"
          className={`perforation-x holes-counter absolute top-[9px] h-3 [--hole-pitch:18px] ${
            sample ? 'inset-x-5' : 'inset-x-[22px] min-[760px]:inset-x-5'
          }`}
        />
        {children}
        {/* Whose ticket it is: the name is the only thing printed at its foot. */}
        <p className="mt-3 truncate text-small font-bold text-ink-on-stock">{name}</p>
      </div>
    </Frame>
  );
}
