import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { codeError } from '../hooks/useRoom';
import { CodeInput, CODE_LENGTH } from './CodeInput';
import { TicketError } from './Ticket';
import { TICKET_BUTTON, TICKET_LABEL } from './ticketStyles';

/**
 * A lone stub: the half of the entry ticket that joins, for pages a player reaches when
 * a code or address was wrong (the 404 page, a closed room). The room's own address does
 * the rest: a room you're in takes you back in, one you aren't opens its invite ticket,
 * and a closed one says so.
 *
 * `idPrefix` names the code boxes and the error, so it must be unique on the page.
 */
export function CodeStub({ idPrefix, className = '' }) {
  const navigate = useNavigate();
  const [code, setCode] = useState(() => Array(CODE_LENGTH).fill(''));
  const [error, setError] = useState(null);
  const codeRef = useRef(null);
  const errorId = `${idPrefix}-error`;

  const editCode = (next) => {
    setCode(next);
    setError(null);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const typed = code.join('');
    const badCode = codeError(typed);
    if (badCode) {
      setError(badCode);
      codeRef.current?.focusFirstEmpty();
      return;
    }
    navigate(`/room/${typed}`);
  };

  return (
    // The notches clip box-shadow, so the stub's shadow comes from this wrapper.
    <div className={`drop-shadow-stub ${className}`}>
      <form
        onSubmit={handleSubmit}
        noValidate
        className="rounded-ticket bg-yellow px-[clamp(24px,6vw,40px)] pt-9 pb-10 font-archivo text-ink notch-x [--notch-radius:16px]"
      >
        {/* The boxes are named by their own legend; this is the same words, printed. */}
        <p aria-hidden="true" className={TICKET_LABEL}>
          Room code
        </p>
        <CodeInput
          ref={codeRef}
          idPrefix={idPrefix}
          value={code}
          onChange={editCode}
          invalid={Boolean(error)}
          describedBy={error ? errorId : undefined}
        />
        {error && <TicketError id={errorId}>{error}</TicketError>}
        <button type="submit" className={`${TICKET_BUTTON} mt-6 w-full`}>
          Go to the room
        </button>
      </form>
    </div>
  );
}
