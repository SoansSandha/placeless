import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { SitePage } from '../components/SitePage';
import { CodeInput, CODE_LENGTH } from '../components/CodeInput';
import { TicketError } from '../components/Ticket';
import { TICKET_BUTTON, TICKET_LABEL, TICKET_PAGE } from '../components/ticketStyles';
import { codeError } from '../hooks/useRoom';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

// A standalone link: its ::after reaches 8px above and below, so a thumb can hit it
// without the text growing.
const LINK =
  'rounded-control underline underline-offset-[5px] hover:decoration-2 focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-focus relative after:absolute after:-inset-y-2 after:inset-x-0';

// Most people who land on a wrong URL were trying to reach a room, so the page offers
// the code boxes straight away instead of only a link home.
export default function NotFound() {
  useDocumentTitle('Page not found · Placeless');
  const navigate = useNavigate();
  const [code, setCode] = useState(() => Array(CODE_LENGTH).fill(''));
  const [error, setError] = useState(null);
  const codeRef = useRef(null);

  const editCode = (next) => {
    setCode(next);
    setError(null);
  };

  // The room's own address does the rest: a room you're in takes you back in, one you
  // aren't opens its invite ticket, and a closed one says so.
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
    <SitePage>
      <div className={TICKET_PAGE}>
        <div className="mx-auto max-w-[1248px] pt-[clamp(24px,5vw,64px)]">
          <div className="max-w-[440px]">
            <h1 className="text-headline font-stretch-[66%] text-balance">This page doesn’t exist</h1>
            <p className="mt-4 text-[17px] leading-[1.5] text-pretty text-quiet">
              Looking for a room? Type the code your host shared.
            </p>

            {/* A lone stub: the half of the entry ticket that joins. The notches clip
                box-shadow, so its shadow comes from this wrapper. */}
            <div className="mt-10 drop-shadow-stub">
              <form
                onSubmit={handleSubmit}
                noValidate
                className="rounded-ticket bg-yellow px-[clamp(24px,6vw,40px)] pt-9 pb-10 text-ink notch-x [--notch-radius:16px]"
              >
                {/* The boxes are named by their own legend; this is the same words, printed. */}
                <p aria-hidden="true" className={TICKET_LABEL}>
                  Room code
                </p>
                <CodeInput
                  ref={codeRef}
                  idPrefix="lost-code"
                  value={code}
                  onChange={editCode}
                  invalid={Boolean(error)}
                  describedBy={error ? 'lost-code-error' : undefined}
                />
                {error && <TicketError id="lost-code-error">{error}</TicketError>}
                <button type="submit" className={`${TICKET_BUTTON} mt-6 w-full`}>
                  Go to the room
                </button>
              </form>
            </div>

            <p className="mt-10 text-[16px] leading-[1.5]">
              <Link to="/" className={LINK}>
                Back to home
              </Link>
            </p>
          </div>
        </div>
      </div>
    </SitePage>
  );
}
