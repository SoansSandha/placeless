import { useId } from 'react';

// A quiet 48px button: − or +. Disabled at its limit, with no press scale. It stays
// focusable (aria-disabled, not disabled): pressing + up to the limit would otherwise
// throw a keyboard user's focus back to the top of the page.
function StepButton({ label, disabled, onClick, children }) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-disabled={disabled}
      onClick={disabled ? undefined : onClick}
      className={`grid h-12 w-12 place-items-center rounded-control border-3 text-[26px] leading-none font-extrabold focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-focus ${
        disabled
          ? 'cursor-not-allowed border-transparent bg-disabled text-disabled'
          : 'press cursor-pointer border-outline-quiet text-on-counter'
      }`}
    >
      <span aria-hidden="true">{children}</span>
    </button>
  );
}

/**
 * The host's round length or number of rounds (DESIGN.md → "Number setting"): a printed
 * value between − and +, each disabled at its limit. `format` prints the value ("8 min").
 */
export function NumberSetting({ label, value, min, max, format = String, fewerLabel, moreLabel, onChange }) {
  const labelId = useId();

  return (
    <div role="group" aria-labelledby={labelId}>
      <p id={labelId} className="text-label uppercase text-quiet">
        {label}
      </p>
      <div className="mt-2 flex items-center gap-2">
        <StepButton label={fewerLabel} disabled={value <= min} onClick={() => onChange(value - 1)}>
          −
        </StepButton>
        {/* Wide enough for "15 min", so the buttons don't move as the number grows. */}
        <output aria-live="polite" className="min-w-[3.2em] text-center text-value font-stretch-[75%] tabular-nums">
          {format(value)}
        </output>
        <StepButton label={moreLabel} disabled={value >= max} onClick={() => onChange(value + 1)}>
          +
        </StepButton>
      </div>
    </div>
  );
}
