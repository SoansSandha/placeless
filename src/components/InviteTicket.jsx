import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useRoom } from '../hooks/useRoom';
import { getSavedName } from '../lib/player';
import { Ticket, TicketError, TicketFacts } from './Ticket';
import { TICKET_BUTTON, TICKET_INPUT, TICKET_LABEL } from './ticketStyles';

// A standalone link: its ::after reaches 8px above and below, so a thumb can hit it
// without the text growing.
const LINK =
  'rounded-control underline underline-offset-[4px] hover:decoration-2 focus-visible:outline-3 focus-visible:outline-offset-3 relative after:absolute after:-inset-y-2 after:inset-x-0';

/**
 * The ticket an invite link opens: the entry ticket with the room already chosen. The
 * coral body holds only "Your name" and "Join the room", so an invited player can't
 * create a room by mistake; the stub prints the room's code. Creating a new room is a
 * small link under the ticket.
 *
 * `code` is a valid room code. `initialName` fills the name when the player brings one
 * from another ticket (else the remembered one).
 */
export function InviteTicket({ code, initialName }) {
  const { joinRoom, loading, joining, failure, clearFailure } = useRoom();
  const [name, setName] = useState(() => initialName ?? getSavedName());
  const nameRef = useRef(null);

  // A name the server turns down sends the player back to the field. A code it turns
  // down can't be fixed here, so the message ends with a way to type another.
  useEffect(() => {
    if (failure?.field === 'name') nameRef.current?.focus();
  }, [failure]);

  const errorFor = (field) => (failure?.field === field ? failure.message : null);

  const editName = (event) => {
    setName(event.target.value);
    if (failure) clearFailure();
  };

  const handleJoin = (event) => {
    event.preventDefault();
    if (!loading) joinRoom(name, code);
  };

  const nameError = errorFor('name');
  const codeError = errorFor('code');
  const joinError = errorFor(null);

  // The name travels with the player to the other tickets, so it isn't typed twice.
  const carryName = { name };

  const body = (
    <>
      <h1 id="invite-headline" className="text-display font-stretch-[66%] text-balance min-[980px]:text-wrap">
        <span className="min-[980px]:block">Join room</span> <span className="min-[980px]:block">{code}</span>
      </h1>
      <TicketFacts />
      <form onSubmit={handleJoin} noValidate className="mt-9">
        <label htmlFor="invite-name" className={TICKET_LABEL}>
          Your name
        </label>
        <div className="flex flex-col gap-3 min-[600px]:max-w-[560px] min-[600px]:flex-row">
          <input
            ref={nameRef}
            id="invite-name"
            type="text"
            value={name}
            onChange={editName}
            autoComplete="nickname"
            autoCapitalize="words"
            enterKeyHint="go"
            maxLength={20}
            aria-invalid={Boolean(nameError)}
            aria-describedby={nameError ? 'invite-name-error' : undefined}
            className={`${TICKET_INPUT} min-[600px]:min-w-0 min-[600px]:flex-1 min-[980px]:w-[340px] min-[980px]:flex-none`}
          />
          <button type="submit" aria-disabled={loading} className={`${TICKET_BUTTON} min-[600px]:shrink-0`}>
            {joining ? 'Joining…' : 'Join the room'}
          </button>
        </div>
        {nameError && <TicketError id="invite-name-error">{nameError}</TicketError>}
        {codeError && (
          <TicketError id="invite-code-error" alert>
            {codeError}{' '}
            <Link to="/play/join" state={carryName} className={`${LINK} focus-visible:outline-ink`}>
              Type a different code
            </Link>
            .
          </TicketError>
        )}
        {joinError && (
          <TicketError id="invite-error" alert>
            {joinError}
          </TicketError>
        )}
      </form>
    </>
  );

  // Printed like a real stub: the room it admits you to. The headline already says it,
  // so this is the same fact on the other half of the paper.
  const stub = (
    <dl>
      <dt className="text-label uppercase text-ink-on-stock">Room</dt>
      <dd className="mt-2 text-[length:clamp(3.5rem,5.5vw,5.5rem)] leading-[0.9] font-[850] font-stretch-[75%] tracking-[0.04em]">
        {code}
      </dd>
    </dl>
  );

  return (
    <>
      <Ticket labelledBy="invite-headline" body={body} stub={stub} />
      <p className="mx-auto mt-10 max-w-[1248px] text-[16px] leading-[1.5]">
        <Link to="/play" state={carryName} className={`${LINK} focus-visible:outline-focus`}>
          Create a new room instead
        </Link>
      </p>
    </>
  );
}
