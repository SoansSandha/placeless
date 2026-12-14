import { useImperativeHandle, useRef } from 'react';

export const CODE_LENGTH = 4;

// Room codes are capital letters and digits (create_room, migration 0003).
const clean = (text) => text.toUpperCase().replace(/[^A-Z0-9]/g, '');

// A pasted invite link carries the code (…/room/XXXX, or …/play/join?code=XXXX); take
// that rather than the letters of the whole address.
function codeFromPaste(text) {
  const fromLink = text.match(/(?:\/room\/|[?&]code=)([A-Za-z0-9]{4})\b/);
  return fromLink ? fromLink[1].toUpperCase() : clean(text);
}

/**
 * The room code as four boxes. Typing moves to the next box, Backspace in an empty box
 * goes back, the arrow keys move between boxes, and a pasted code (or invite link)
 * fills them all. Nothing animates while you type.
 *
 * `value` is an array of four characters ('' for an empty box). The ref has
 * `focusFirstEmpty()`, for when an error sends the player back to the code.
 */
export function CodeInput({ ref, idPrefix, value, onChange, invalid = false, describedBy, disabled = false }) {
  const boxes = useRef([]);

  const focusBox = (index) => boxes.current[Math.max(0, Math.min(CODE_LENGTH - 1, index))]?.focus();

  useImperativeHandle(ref, () => ({
    focusFirstEmpty() {
      const empty = value.findIndex((char) => !char);
      focusBox(empty === -1 ? 0 : empty);
    },
  }));

  // Writes characters from `start` onwards and moves to the box after the last one.
  const fill = (start, chars) => {
    const next = [...value];
    [...chars].slice(0, CODE_LENGTH - start).forEach((char, offset) => {
      next[start + offset] = char;
    });
    onChange(next);
    focusBox(start + chars.length);
  };

  const handleChange = (index, event) => {
    let chars = clean(event.target.value);
    if (!chars) {
      const next = [...value];
      next[index] = '';
      onChange(next);
      return;
    }
    // A character typed after the one already in the box replaces it.
    if (chars.length === 2 && chars[0] === value[index]) chars = chars.slice(1);
    fill(index, chars);
  };

  const handleKeyDown = (index, event) => {
    if (event.key === 'Backspace' && !value[index] && index > 0) {
      event.preventDefault();
      const next = [...value];
      next[index - 1] = '';
      onChange(next);
      focusBox(index - 1);
    } else if (event.key === 'ArrowLeft' && index > 0) {
      event.preventDefault();
      focusBox(index - 1);
    } else if (event.key === 'ArrowRight' && index < CODE_LENGTH - 1) {
      event.preventDefault();
      focusBox(index + 1);
    }
  };

  const handlePaste = (index, event) => {
    const chars = codeFromPaste(event.clipboardData.getData('text'));
    if (!chars) return;
    event.preventDefault();
    // A whole code goes in from the first box, wherever it was pasted.
    fill(chars.length >= CODE_LENGTH ? 0 : index, chars);
  };

  return (
    <fieldset aria-describedby={describedBy} disabled={disabled}>
      <legend className="sr-only">Room code</legend>
      <div className="grid max-w-[254px] grid-cols-4 gap-2.5">
        {value.map((char, index) => (
          <input
            key={index}
            ref={(element) => {
              boxes.current[index] = element;
            }}
            id={`${idPrefix}-${index + 1}`}
            type="text"
            value={char}
            onChange={(event) => handleChange(index, event)}
            onKeyDown={(event) => handleKeyDown(index, event)}
            onPaste={(event) => handlePaste(index, event)}
            // Selecting the character means a new one replaces it.
            onFocus={(event) => event.target.select()}
            aria-label={`Room code, character ${index + 1} of ${CODE_LENGTH}`}
            aria-invalid={invalid}
            inputMode="text"
            autoCapitalize="characters"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint={index === CODE_LENGTH - 1 ? 'go' : 'next'}
            className="h-[66px] w-full min-w-0 rounded-control border-3 border-ink bg-white p-0 text-center text-[30px] leading-none font-[850] font-stretch-[75%] text-ink uppercase caret-ink focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-ink"
          />
        ))}
      </div>
    </fieldset>
  );
}
