import { useEffect, useRef, useState } from 'react';
import { nameMaxLength, normaliseName, useRoom } from '../hooks/useRoom';
import { getSavedName } from '../lib/player';
import { CodeInput, CODE_LENGTH } from './CodeInput';
import { Ticket, TicketError, TicketFacts } from './Ticket';
import { TICKET_BUTTON, TICKET_INPUT, TICKET_LABEL } from './ticketStyles';

/**
 * The entry ticket, on the homepage and the Play page. One "Your name" field on the coral
 * body serves both halves: Create a room sits beside it, and the perforated yellow stub
 * joins a room with a code. The name field is in neither form, so Enter in it never
 * creates a room by mistake; it joins only once a whole code is typed. Enter in the code
 * boxes joins.
 *
 * `initialName` fills the name when the player brings one from another ticket (else the
 * remembered one). `initialCode` fills the code boxes from the start, and `focusCode`
 * puts the cursor in the first empty one, for the Join page.
 *
 * `compact` is the short ticket that closes the homepage: a smaller heading and no
 * facts. `idPrefix` keeps its ids apart from the ticket at the top of the same page.
 */
export function EntryTicket({ initialName, initialCode = '', focusCode = false, compact = false, idPrefix = '' }) {
  const { createRoom, joinRoom, loading, creating, joining, failure, clearFailure } = useRoom();
  const [name, setName] = useState(() => initialName ?? getSavedName());
  const [code, setCode] = useState(() => Array.from({ length: CODE_LENGTH }, (_, index) => initialCode[index] ?? ''));
  const nameRef = useRef(null);
  const codeRef = useRef(null);
  const id = (base) => `${idPrefix}${base}`;

  // The Join page is for typing a code, so the cursor starts there, with the whole stub on
  // screen: on a phone it sits under the body. Focus alone doesn't scroll a box that
  // already has focus, and the page's scroll reset can come after it, so the stub is
  // scrolled into view as well. Nothing moves when it's already in view.
  useEffect(() => {
    if (!focusCode) return;
    codeRef.current?.focusFirstEmpty();
    document.getElementById(`${idPrefix}join`)?.scrollIntoView({ block: 'nearest' });
  }, [focusCode, idPrefix]);

  // A failed submit sends the player to the field it's about, whichever half they pressed.
  // Each failure is a new object, so the same mistake twice still moves focus.
  useEffect(() => {
    if (!failure) return;
    if (failure.field === 'name') nameRef.current?.focus();
    if (failure.field === 'code') codeRef.current?.focusFirstEmpty();
  }, [failure]);

  const errorFor = (action, field) =>
    failure?.action === action && failure.field === field ? failure.message : null;

  const editName = (event) => {
    setName(event.target.value);
    if (failure) clearFailure();
  };
  const editCode = (next) => {
    setCode(next);
    if (failure) clearFailure();
  };

  const create = () => {
    if (!loading) createRoom(name);
  };
  const join = () => {
    if (!loading) joinRoom(name, code.join(''));
  };
  const handleJoin = (event) => {
    event.preventDefault();
    join();
  };
  const nameKeyDown = (event) => {
    if (event.key === 'Enter' && code.join('').length === CODE_LENGTH) join();
  };

  const nameError = failure?.field === 'name' ? failure.message : null;
  const createError = errorFor('create', null);
  const codeError = errorFor('join', 'code');
  const joinError = errorFor('join', null);
  const typedName = normaliseName(name);

  const heading = compact ? (
    <h2 id={id('home-headline')} className="text-display font-stretch-[66%] text-balance">
      One code gets everyone in.
    </h2>
  ) : (
    <h1 id={id('home-headline')} className="text-display font-stretch-[66%] text-balance min-[980px]:text-wrap">
      <span className="min-[980px]:block">Everyone knows</span>{' '}
      <span className="min-[980px]:block">where you are.</span>{' '}
      <span className="min-[980px]:block">Except one of you.</span>
    </h1>
  );

  const body = (
    <>
      {heading}
      {!compact && <TicketFacts />}
      {/* On a wide screen both forms sit at the foot of their half, so the two buttons line
          up. An error prints in the paper's margin there, so it can't push them down. */}
      <div className={`relative min-[980px]:mt-auto ${compact ? 'pt-7' : 'pt-9'}`}>
        <label htmlFor={id('your-name')} className={TICKET_LABEL}>
          Your name
        </label>
        <div className="flex flex-col gap-3 min-[600px]:max-w-[560px] min-[600px]:flex-row">
          <input
            ref={nameRef}
            id={id('your-name')}
            type="text"
            value={name}
            onChange={editName}
            onKeyDown={nameKeyDown}
            autoComplete="nickname"
            autoCapitalize="words"
            enterKeyHint="done"
            maxLength={nameMaxLength(name)}
            aria-invalid={Boolean(nameError)}
            aria-describedby={nameError ? id('name-error') : undefined}
            className={`${TICKET_INPUT} min-[600px]:min-w-0 min-[600px]:flex-1 min-[980px]:max-w-[340px]`}
          />
          <button
            id={id('create-room')}
            type="button"
            aria-disabled={loading}
            onClick={create}
            className={`${TICKET_BUTTON} min-[600px]:shrink-0`}
          >
            {creating ? 'Creating…' : 'Create a room'}
          </button>
        </div>
        <div className="min-[980px]:absolute min-[980px]:inset-x-0 min-[980px]:top-full">
          {nameError && <TicketError id={id('name-error')}>{nameError}</TicketError>}
          {createError && (
            <TicketError id={id('create-error')} alert>
              {createError}
            </TicketError>
          )}
        </div>
      </div>
    </>
  );

  const stub = (
    <>
      {/* The compact stub sets its heading on one line, so it stands no taller than the body. */}
      <h2 id={id('join-heading')} className={`${compact ? 'text-title' : 'text-headline'} font-stretch-[66%]`}>
        <span className={compact ? '' : 'min-[980px]:block'}>Got a</span> code?
      </h2>
      <p id={id('join-hint')} className={`max-w-[30ch] text-body text-ink-on-stock min-[980px]:mt-auto ${compact ? 'pt-2' : 'pt-3.5'}`}>
        Type the code your host shared: four letters or numbers.
      </p>
      <form onSubmit={handleJoin} noValidate className={`${compact ? 'mt-4' : 'mt-6'} min-[600px]:max-w-[560px]`}>
        <CodeInput
          ref={codeRef}
          idPrefix={id('join-code')}
          value={code}
          onChange={editCode}
          invalid={Boolean(codeError)}
          describedBy={codeError ? `${id('join-hint')} ${id('join-code-error')}` : id('join-hint')}
        />
        {codeError && <TicketError id={id('join-code-error')}>{codeError}</TicketError>}
        {/* The name is on the body; this says which one the room will see. */}
        <p className="mt-4 text-small font-bold text-ink-on-stock">
          {typedName ? `You’ll join as ${typedName}.` : 'Fill in “Your name” first.'}
        </p>
        <button type="submit" aria-disabled={loading} className={`${TICKET_BUTTON} mt-3 w-full`}>
          {joining ? 'Joining…' : 'Join the room'}
        </button>
        {joinError && (
          <TicketError id={id('join-error')} alert>
            {joinError}
          </TicketError>
        )}
      </form>
    </>
  );

  return (
    <Ticket
      labelledBy={id('home-headline')}
      body={body}
      stub={stub}
      stubId={id('join')}
      stubLabelledBy={id('join-heading')}
    />
  );
}
