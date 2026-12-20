import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Stub } from './Stub';

// A press shorter than this never opens, so a passing touch doesn't flash the secret.
const HOLD_DELAY_MS = 90;
// Screen readers activate with a click and can't hold, so a click shows it this long.
const CLICK_SHOW_MS = 4000;
// The click a browser fires at the end of a press (pointer, Enter or Space) belongs to
// that press. Only a click with no press around it is a screen reader's.
const PRESS_CLICK_WINDOW_MS = 700;

// What the field holds. The Spy's stub differs from everyone else's only in these
// words (DESIGN.md, the No Tell Rule).
function describeSecret(me) {
  if (me?.is_spy) {
    return {
      headline: 'You’re the Spy',
      hint: 'Listen for the location in their questions.',
      announcement: 'You’re the Spy. Listen for the location in their questions.',
    };
  }
  if (me?.location) {
    return {
      headline: me.location,
      hint: 'Everyone but the Spy has this location.',
      announcement: `Your location: ${me.location}.`,
    };
  }
  // Only while the player's own row is still loading.
  return { headline: 'Dealing…', hint: '', announcement: '' };
}

// Press and hold to read, let go to cover. Pointer and keyboard holds both work, and a
// screen reader's click shows it for a few seconds. It covers again whenever the
// player stops holding, leaves the cover, or puts the page away.
function usePeek() {
  const [open, setOpen] = useState(false);
  // Nothing animates on a keyboard action, so a key opens and closes it at once.
  const [instant, setInstant] = useState(false);
  const holdTimer = useRef(null);
  const clickTimer = useRef(null);
  const lastPressAt = useRef(0);

  const cancelTimers = useCallback(() => {
    clearTimeout(holdTimer.current);
    clearTimeout(clickTimer.current);
  }, []);

  const hide = useCallback(() => {
    cancelTimers();
    setOpen(false);
  }, [cancelTimers]);

  const show = useCallback((withoutMotion) => {
    setInstant(withoutMotion);
    setOpen(true);
  }, []);

  useEffect(() => {
    const coverWhenHidden = () => {
      if (document.hidden) hide();
    };
    document.addEventListener('visibilitychange', coverWhenHidden);
    return () => {
      document.removeEventListener('visibilitychange', coverWhenHidden);
      cancelTimers();
    };
  }, [hide, cancelTimers]);

  const endPress = () => {
    lastPressAt.current = Date.now();
    hide();
  };

  const handlers = {
    onPointerDown(event) {
      if (event.button !== 0) return;
      lastPressAt.current = Date.now();
      // Keep the hold while the finger drifts off the cover.
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // A synthetic pointer can't be captured; the hold still works without it.
      }
      clearTimeout(holdTimer.current);
      holdTimer.current = setTimeout(() => show(false), HOLD_DELAY_MS);
    },
    onPointerUp: endPress,
    onPointerCancel: endPress,
    onLostPointerCapture: endPress,
    // A long press would otherwise open the browser's menu over the cover.
    onContextMenu(event) {
      event.preventDefault();
    },
    onKeyDown(event) {
      if (event.key !== ' ' && event.key !== 'Enter') return;
      event.preventDefault();
      if (event.repeat) return;
      lastPressAt.current = Date.now();
      show(true);
    },
    onKeyUp(event) {
      if (event.key !== ' ' && event.key !== 'Enter') return;
      // Stops Space from clicking the cover as the key comes up.
      event.preventDefault();
      endPress();
    },
    onClick() {
      if (Date.now() - lastPressAt.current < PRESS_CLICK_WINDOW_MS) return;
      show(true);
      clearTimeout(clickTimer.current);
      clickTimer.current = setTimeout(hide, CLICK_SHOW_MS);
    },
    onBlur: hide,
  };

  return { open, instant, handlers };
}

// Your stub for the round: "YOUR SECRET" over a navy field, hidden by a hatched cover
// until you press and hold (DESIGN.md → "Signature: the stub and its cover"). The label
// is the same for every player and true for each: a location, or being the Spy.
// `sample` shows a made-up player's stub outside the game (see Stub).
export function RoleCard({ me, sample = false, className = '' }) {
  const labelId = useId();
  const hintId = useId();
  const { open, instant, handlers } = usePeek();
  const secret = describeSecret(me);
  // Long names and "You're the Spy" set a size down so they fit the field in two lines.
  const long = secret.headline.length > 12;

  // The cover lifts in 220ms and drops in 160ms, reversing from wherever it is when
  // the player lets go. Reduced motion fades it instead; a keyboard press doesn't move it.
  const coverMotion = instant
    ? ''
    : `transition-transform ease-out ${open ? 'duration-220' : 'duration-160'} motion-reduce:transition-opacity motion-reduce:duration-120 motion-reduce:ease-[ease]`;
  const coverPlace = open ? '-translate-y-[104%] motion-reduce:translate-y-0 motion-reduce:opacity-0' : '';

  return (
    <Stub labelledBy={labelId} name={me?.username} sample={sample} className={className}>
      <p id={labelId} className="text-label uppercase text-ink-on-stock">
        Your secret
      </p>
      {/* The field clips the lifted cover, so the focus ring goes on the field. Its height
          is in rem (124px, 156px from 760px, at the default text size), so larger text
          gets a taller field instead of a clipped hint. "Locked in" (Playing) matches it. */}
      <div className="relative mt-2 h-[7.75rem] overflow-hidden rounded-control border-3 border-ink bg-ink has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-ink min-[760px]:h-[9.75rem]">
        {/* The words are in the page all round, under the cover. While covered they're
            inert, so find-in-page, text selection and screen readers can't reach them;
            and never translated, so a translation pop-up can't print them either. */}
        <div
          aria-hidden={!open}
          inert={!open}
          translate="no"
          className="absolute inset-0 grid select-none place-items-center px-3 text-center text-white"
        >
          <div>
            <p
              className={`text-balance font-stretch-[66%] ${
                long
                  ? 'text-[44px] leading-[0.92] font-[850] min-[760px]:text-[50px]'
                  : 'text-headline min-[760px]:text-[66px]'
              }`}
            >
              {secret.headline}
            </p>
            {secret.hint && <p className="mt-1.5 text-small text-quiet-on-ink">{secret.hint}</p>}
          </div>
        </div>

        <button
          type="button"
          aria-describedby={hintId}
          {...handlers}
          className={`hatch absolute inset-0 grid w-full cursor-pointer touch-none select-none place-items-center text-center text-ink outline-none [-webkit-touch-callout:none] ${coverMotion} ${coverPlace}`}
        >
          {/* The words sit on a patch of plain stock: over the hatching's darker lines the
              hint fell to 4.0:1, under the 4.5:1 that small text needs. */}
          <span className="rounded-control bg-coral px-3 py-2">
            <span className="block text-value font-stretch-[75%]">Hold to read</span>
            <span id={hintId} className="mt-1 block text-small text-ink-on-stock">
              Let go and it covers again
            </span>
          </span>
          {/* The cover's lower edge is torn along a perforation, like a strip you lift off. */}
          <span
            aria-hidden="true"
            className="perforation-x holes-ink absolute inset-x-0 -bottom-1.5 h-3"
          />
        </button>
      </div>
      {/* Spoken only when the player opens it, never on its own. */}
      <p className="sr-only" aria-live="assertive">
        {open ? secret.announcement : ''}
      </p>
    </Stub>
  );
}
