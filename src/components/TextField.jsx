import { useEffect, useRef } from 'react';

// A form error. The text stays in ink for contrast; the ruby dot (and the ruby
// border on the field) mark it as an error. Ruby text itself is under 4.5:1.
export function FieldError({ id, children }) {
  return (
    <p id={id} role="alert" className="mt-2 px-2 flex items-start gap-2 text-sm font-bold text-[#0d253d] dark:text-[#eef1fb]">
      <span aria-hidden="true" className="mt-1.5 w-2 h-2 shrink-0 rounded-full bg-[#ea2261]" />
      <span>{children}</span>
    </p>
  );
}

/**
 * A labelled text input. The label stays visible while typing (a placeholder
 * alone vanishes), and `error` is shown under the field and announced.
 */
export function TextField({ id, label, error, className = '', ...inputProps }) {
  const errorId = `${id}-error`;
  const inputRef = useRef(null);

  // A new error moves focus to the field it's about, so the player can fix it
  // straight away instead of hunting for what went wrong.
  useEffect(() => {
    if (error) inputRef.current?.focus();
  }, [error]);

  return (
    <div>
      <label htmlFor={id} className="block mb-2 px-2 text-sm font-bold text-[#273951] dark:text-[#c3cbe2]">
        {label}
      </label>
      <input
        ref={inputRef}
        id={id}
        type="text"
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        className={`w-full px-6 py-4 rounded-full bg-white dark:bg-[#14163a] border-2 focus:border-[#533afd] focus:outline-none text-[#0d253d] dark:text-[#eef1fb] font-bold placeholder:text-[#64748d]/50 dark:placeholder:text-[#8b95b8]/50 transition-colors text-lg ${
          error ? 'border-[#ea2261]' : 'border-[#e3e8ee] dark:border-[#2a2d5c]'
        } ${className}`}
        {...inputProps}
      />
      {error && <FieldError id={errorId}>{error}</FieldError>}
    </div>
  );
}
