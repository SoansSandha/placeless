import { useTheme } from '../hooks/useTheme';

const CHOICES = [
  { value: 'dark', label: 'Dark' },
  { value: 'light', label: 'Light' },
];

/**
 * The theme switch: two printed choices in one frame, the current one filled in the
 * counter's text colour. A ring around the frame shows keyboard focus, and the focused
 * word is underlined, since a ring around one half would cut into the other.
 * `className` places it: the header shows it from 600px, the footer below that.
 */
export function ThemeSwitch({ className = '' }) {
  const { theme, chooseTheme } = useTheme();

  return (
    <div
      role="group"
      aria-label="Theme"
      className={`flex shrink-0 rounded-control border-3 border-outline-quiet has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-focus ${className}`}
    >
      {CHOICES.map(({ value, label }) => {
        const chosen = theme === value;
        return (
          <button
            key={value}
            type="button"
            aria-pressed={chosen}
            onClick={() => chooseTheme(value)}
            className={`h-[34px] cursor-pointer px-[7px] text-[13px] min-[360px]:px-[9px] font-[650] decoration-2 underline-offset-4 transition-colors duration-150 focus-visible:underline focus-visible:outline-none min-[600px]:h-[38px] min-[600px]:px-3 min-[600px]:text-[14px] ${
              chosen ? 'bg-on-counter text-counter' : 'text-on-counter hover:bg-row-hover'
            }`}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}
