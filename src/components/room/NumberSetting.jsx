import { useId } from 'react';

// The marks on the step buttons, drawn rather than typed: a minus, and a plus.
const MINUS = 'M6 12h12';
const PLUS = 'M6 12h12M12 6v12';

// A quiet 48px button: minus or plus. Disabled at its limit, with no press scale. It
// stays focusable (aria-disabled, not disabled): pressing plus up to the limit would
// otherwise throw a keyboard user's focus back to the top of the page.
function StepButton({ label, mark, disabled, onClick }) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-disabled={disabled}
      onClick={disabled ? undefined : onClick}
      className={`grid h-12 w-12 place-items-center rounded-control border-3 focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-focus ${
        disabled
          ? 'cursor-not-allowed border-transparent bg-disabled text-disabled'
          : 'press cursor-pointer border-outline-quiet text-on-counter'
      }`}
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" className="h-6 w-6" aria-hidden="true">
        <path d={mark} />
      </svg>
    </button>
  );
}

/**
 * The host's round length or number of rounds (DESIGN.md → "Number setting"): a printed
 * value between a minus and a plus button, each disabled at its limit. `format` prints the value ("8 min").
 */
export function NumberSetting({ label, value, min, max, format = String, fewerLabel, moreLabel, onChange }) {
  const labelId = useId();

  return (
    <div role="group" aria-labelledby={labelId}>
      <p id={labelId} className="text-label uppercase text-quiet">
        {label}
      </p>
      <div className="mt-2 flex items-center gap-2">
        <StepButton label={fewerLabel} mark={MINUS} disabled={value <= min} onClick={() => onChange(value - 1)} />
        {/* Wide enough for "15 min", so the buttons don't move as the number grows. */}
        <output aria-live="polite" className="min-w-[3.2em] text-center text-value font-stretch-[75%] tabular-nums">
          {format(value)}
        </output>
        <StepButton label={moreLabel} mark={PLUS} disabled={value >= max} onClick={() => onChange(value + 1)} />
      </div>
    </div>
  );
}
