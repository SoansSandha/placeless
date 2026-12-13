import { useEffect, useId, useRef, useState } from 'react';
import { LOCATIONS } from '../../data/locations';

/**
 * Every place a round can be, open to every player from the same quiet button (D4).
 * At rest it looks the same for everyone, and picking a place does the same visible
 * thing for everyone (the No Tell Rule): the place fills coral and the bar turns into a
 * coral stub that asks to confirm. Only the Spy's confirm sends a guess; Playing decides
 * that, so this sheet never knows who is holding it.
 *
 * A phone gets a sheet that rises to 92% of the screen; from 760px it is a centred
 * window. Its height is fixed, so filtering never makes it jump.
 *
 * `instant` means it was opened from the keyboard: it opens without motion (nothing
 * animates on a keyboard action) and focus starts in the filter.
 */
export function LocationsSheet({ open, instant = false, onClose, onGuess }) {
  const dialogRef = useRef(null);
  const headingRef = useRef(null);
  const filterRef = useRef(null);
  const confirmRef = useRef(null);
  const focusConfirmNext = useRef(false);
  const [query, setQuery] = useState('');
  const [picked, setPicked] = useState(null);
  const headingId = useId();
  const descriptionId = useId();

  // The native dialog does the modal work: the backdrop, Escape, keeping focus inside
  // and handing it back to the Locations button on close.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      // Opened from a keyboard, or with a mouse, the player can type at once. Tapped open
      // on a touch screen, focusing the filter would throw the on-screen keyboard up over
      // the list, so focus starts on the heading.
      const touch = window.matchMedia('(pointer: coarse)').matches;
      if (instant || !touch) filterRef.current?.focus();
      else headingRef.current?.focus();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open, instant]);

  // The page behind a modal shouldn't scroll under the finger.
  useEffect(() => {
    if (!open) return undefined;
    const root = document.documentElement;
    root.classList.add('overflow-hidden');
    return () => root.classList.remove('overflow-hidden');
  }, [open]);

  // Type, Enter, Enter: Enter in the filter picks the first match, and the confirm takes
  // focus once it is enabled.
  useEffect(() => {
    if (picked && focusConfirmNext.current) {
      focusConfirmNext.current = false;
      confirmRef.current?.focus();
    }
  }, [picked]);

  const needle = query.trim().toLowerCase();
  const matches = needle ? LOCATIONS.filter((place) => place.toLowerCase().includes(needle)) : LOCATIONS;
  const armed = Boolean(picked);

  // Every way the dialog closes (Escape, the backdrop, Close, a guess) ends here, so the
  // next opening starts clean.
  const handleClose = () => {
    setQuery('');
    setPicked(null);
    onClose();
  };

  const handleFilterKey = (event) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    if (matches.length === 0) return;
    focusConfirmNext.current = true;
    setPicked(matches[0]);
  };

  const confirm = () => {
    if (!picked) return;
    const place = picked;
    dialogRef.current?.close();
    onGuess(place);
  };

  const opening = instant
    ? ''
    : 'motion-safe:animate-sheet-in motion-safe:min-[760px]:animate-window-in motion-reduce:animate-fade-in backdrop:animate-fade-in';

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={headingId}
      aria-describedby={descriptionId}
      onClose={handleClose}
      // The dialog itself is only hit outside its content: that's a tap on the backdrop.
      onClick={(event) => {
        if (event.target === event.currentTarget) dialogRef.current?.close();
      }}
      className={`mx-auto mt-auto mb-0 h-[92dvh] max-h-none w-full max-w-[480px] overflow-hidden rounded-t-ticket border-0 bg-counter p-0 font-archivo text-on-counter backdrop:bg-backdrop open:flex open:flex-col min-[760px]:m-auto min-[760px]:h-[min(740px,calc(100dvh-64px))] min-[760px]:w-[calc(100%-64px)] min-[760px]:max-w-[860px] min-[760px]:rounded-ticket ${opening}`}
    >
      <div className="px-5 pt-6 pb-3.5 min-[760px]:grid min-[760px]:grid-cols-[minmax(0,1fr)_280px] min-[760px]:items-end min-[760px]:gap-x-7 min-[760px]:px-7 min-[760px]:pt-7 min-[760px]:pb-[18px]">
        <div>
          <h2
            ref={headingRef}
            id={headingId}
            tabIndex={-1}
            className="text-title font-stretch-[66%] focus:outline-none"
          >
            Locations
          </h2>
          <p id={descriptionId} className="mt-2 max-w-[46ch] text-[14px] leading-[1.45] text-pretty text-quiet min-[760px]:max-w-none">
            Every place a round can be. Only the Spy’s guess counts, and it ends the round,
            right or wrong.
          </p>
        </div>
        <label className="mt-4 block min-[760px]:mt-0">
          <span className="sr-only">Filter places</span>
          <input
            ref={filterRef}
            type="text"
            inputMode="search"
            enterKeyHint="go"
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={handleFilterKey}
            placeholder={`Type to filter ${LOCATIONS.length} places`}
            className="h-12 w-full rounded-control border-3 border-input-edge bg-white px-3.5 text-[17px] font-[550] text-ink placeholder:text-placeholder focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus"
          />
        </label>
      </div>

      <div
        role="group"
        aria-label="Places"
        className="grid min-h-0 flex-1 grid-cols-2 content-start gap-1.5 overflow-y-auto overscroll-contain px-4 pt-1 pb-4 [scrollbar-color:var(--counter-outline-quiet)_transparent] [scrollbar-width:thin] min-[760px]:grid-cols-4 min-[760px]:px-7 min-[760px]:pb-5"
      >
        {matches.map((place) => {
          const isPicked = place === picked;
          return (
            <button
              key={place}
              type="button"
              aria-pressed={isPicked}
              onClick={() => setPicked(place)}
              className={`press min-h-12 cursor-pointer rounded-control px-3 py-1.5 text-left text-[16px] leading-[1.15] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus ${
                isPicked ? 'bg-coral font-extrabold text-ink' : 'bg-row font-[650] text-on-counter hover:bg-row-hover'
              }`}
            >
              {place}
            </button>
          );
        })}
        {matches.length === 0 && (
          <p className="col-span-full px-1 py-[18px] text-body text-quiet">
            No place matches “{query.trim()}”. Try fewer letters.
          </p>
        )}
      </div>

      {/* The bar turns into a coral stub once there's a guess to confirm. */}
      <div
        className={`relative grid grid-cols-[1fr_1.4fr] gap-x-2.5 gap-y-3 px-4 pt-[26px] pb-[calc(16px+env(safe-area-inset-bottom,0px))] transition-colors duration-200 min-[760px]:grid-cols-[minmax(0,1fr)_auto_auto] min-[760px]:items-center min-[760px]:px-7 min-[760px]:pt-7 min-[760px]:pb-5 ${
          armed ? 'bg-coral text-ink' : 'bg-counter'
        }`}
      >
        {/* A perforation divides the list from its bar; on the coral stub its holes show
            the counter behind the paper. */}
        <span
          aria-hidden="true"
          className={`perforation-x absolute inset-x-4 top-2 h-2.5 [--hole-radius:3.5px] min-[760px]:inset-x-7 ${
            armed ? 'holes-counter' : ''
          }`}
        />
        <div aria-live="polite" className="col-span-2 flex min-h-[52px] flex-col justify-center min-[760px]:col-span-1">
          {armed ? (
            <>
              <p className="text-title text-balance font-stretch-[66%]">Guess {picked}?</p>
              <p className="mt-1 text-[14px] text-ink-on-stock">This ends the round, right or wrong.</p>
            </>
          ) : (
            <p className="text-body text-quiet">If you’re the Spy, pick the place you think it is.</p>
          )}
        </div>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          className={`press min-h-[54px] cursor-pointer rounded-control border-3 bg-transparent px-4 text-body-lg font-extrabold focus-visible:outline-3 focus-visible:outline-offset-3 min-[760px]:min-w-[140px] min-[760px]:px-[22px] ${
            armed
              ? 'border-ink text-ink focus-visible:outline-ink'
              : 'border-outline-quiet text-on-counter focus-visible:outline-focus'
          }`}
        >
          {armed ? 'Not yet' : 'Close'}
        </button>
        <button
          ref={confirmRef}
          type="button"
          disabled={!armed}
          onClick={confirm}
          className={`min-h-[54px] rounded-control px-3.5 py-2 text-body-lg leading-[1.1] font-extrabold focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-ink min-[760px]:min-w-[230px] ${
            armed
              ? 'press cursor-pointer bg-ink text-white hover:bg-ink-hover'
              : 'cursor-not-allowed disabled:bg-disabled disabled:text-disabled'
          }`}
        >
          {armed ? `Guess ${picked}` : 'Guess'}
        </button>
      </div>
    </dialog>
  );
}
