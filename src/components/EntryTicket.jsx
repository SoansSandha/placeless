import { useEffect, useRef, useState } from 'react';
import { useRoom } from '../hooks/useRoom';
import { getSavedName } from '../lib/player';
import { CodeInput, CODE_LENGTH } from './CodeInput';
import { Ticket, TicketError, TicketFacts } from './Ticket';
import { TICKET_BUTTON, TICKET_INPUT, TICKET_LABEL } from './ticketStyles';

/**
 * The entry ticket, on the homepage and the Play page. The coral body creates a room;
 * the perforated yellow stub joins one with a code. Each half has its own name field,
 * kept in step, so each works on its own: Enter does what's beside it, and nobody
 * joining presses Create by mistake.
 *
 * `initialName` fills the name when the player brings one from another ticket (else the
 * remembered one). `initialCode` fills the code boxes from the start, and `focusCode`
 * puts the cursor in the first empty one, for the Join page.
 */
export function EntryTicket({ initialName, initialCode = '', focusCode = false }) {
  const { createRoom, joinRoom, loading, creating, joining, failure, clearFailure } = useRoom();
  const [name, setName] = useState(() => initialName ?? getSavedName());
  const [code, setCode] = useState(() => Array.from({ length: CODE_LENGTH }, (_, index) => initialCode[index] ?? ''));
  const createNameRef = useRef(null);
  const joinNameRef = useRef(null);
  const codeRef = useRef(null);

  // The Join page is for typing a code, so the cursor starts there, with the whole stub on
  // screen: on a phone it sits under the body. Focus alone doesn't scroll a box that
  // already has focus, and the page's scroll reset can come after it, so the stub is
  // scrolled into view as well. Nothing moves when it's already in view.
  useEffect(() => {
    if (!focusCode) return;
    codeRef.current?.focusFirstEmpty();
    document.getElementById('join')?.scrollIntoView({ block: 'nearest' });
  }, [focusCode]);

  const errorFor = (action, field) =>
    failure?.action === action && failure.field === field ? failure.message : null;

  // A failed submit sends the player to the field it's about. Each failure is a new
  // object, so the same mistake twice still moves focus.
  useEffect(() => {
    if (!failure) return;
    if (failure.field === 'name') (failure.action === 'create' ? createNameRef : joinNameRef).current?.focus();
    if (failure.field === 'code') codeRef.current?.focusFirstEmpty();
  }, [failure]);

  const editName = (event) => {
    setName(event.target.value);
    if (failure) clearFailure();
  };
  const editCode = (next) => {
    setCode(next);
    if (failure) clearFailure();
  };

  const handleCreate = (event) => {
    event.preventDefault();
    if (!loading) createRoom(name);
  };
  const handleJoin = (event) => {
    event.preventDefault();
    if (!loading) joinRoom(name, code.join(''));
  };

  const createNameError = errorFor('create', 'name');
  const createError = errorFor('create', null);
  const joinNameError = errorFor('join', 'name');
  const codeError = errorFor('join', 'code');
  const joinError = errorFor('join', null);

  const body = (
    <>
      <h1 id="home-headline" className="text-display font-stretch-[66%] text-balance min-[980px]:text-wrap">
        <span className="min-[980px]:block">Everyone knows</span>{' '}
        <span className="min-[980px]:block">where you are.</span>{' '}
        <span className="min-[980px]:block">Except one of you.</span>
      </h1>
      <TicketFacts />
      <form onSubmit={handleCreate} noValidate className="mt-9">
        <label htmlFor="create-name" className={TICKET_LABEL}>
          Your name
        </label>
        <div className="flex flex-col gap-3 min-[600px]:max-w-[560px] min-[600px]:flex-row">
          <input
            ref={createNameRef}
            id="create-name"
            type="text"
            value={name}
            onChange={editName}
            autoComplete="nickname"
            autoCapitalize="words"
            enterKeyHint="go"
            maxLength={20}
            aria-invalid={Boolean(createNameError)}
            aria-describedby={createNameError ? 'create-name-error' : undefined}
            className={`${TICKET_INPUT} min-[600px]:min-w-0 min-[600px]:flex-1 min-[980px]:w-[340px] min-[980px]:flex-none`}
          />
          <button id="create-room" type="submit" aria-disabled={loading} className={`${TICKET_BUTTON} min-[600px]:shrink-0`}>
            {creating ? 'Creating…' : 'Create a room'}
          </button>
        </div>
        {createNameError && <TicketError id="create-name-error">{createNameError}</TicketError>}
        {createError && (
          <TicketError id="create-error" alert>
            {createError}
          </TicketError>
        )}
      </form>
    </>
  );

  const stub = (
    <>
      <h2 id="join-heading" className="text-[length:clamp(2.75rem,4vw,3.5rem)] leading-[0.95] font-[850] font-stretch-[66%]">
        <span className="min-[980px]:block">Got a</span> code?
      </h2>
      <p id="join-hint" className="mt-3.5 max-w-[30ch] text-[16px] leading-[1.45] text-ink-on-stock">
        Type the code your host shared: four letters or numbers.
      </p>
      <form onSubmit={handleJoin} noValidate className="mt-6 min-[600px]:max-w-[560px]">
        <CodeInput
          ref={codeRef}
          idPrefix="join-code"
          value={code}
          onChange={editCode}
          invalid={Boolean(codeError)}
          describedBy={codeError ? 'join-hint join-code-error' : 'join-hint'}
        />
        {codeError && <TicketError id="join-code-error">{codeError}</TicketError>}
        <label htmlFor="join-name" className={`${TICKET_LABEL} mt-5`}>
          Your name
        </label>
        <input
          ref={joinNameRef}
          id="join-name"
          type="text"
          value={name}
          onChange={editName}
          autoComplete="nickname"
          autoCapitalize="words"
          enterKeyHint="go"
          maxLength={20}
          aria-invalid={Boolean(joinNameError)}
          aria-describedby={joinNameError ? 'join-name-error' : undefined}
          className={TICKET_INPUT}
        />
        {joinNameError && <TicketError id="join-name-error">{joinNameError}</TicketError>}
        <button type="submit" aria-disabled={loading} className={`${TICKET_BUTTON} mt-3.5 w-full`}>
          {joining ? 'Joining…' : 'Join the room'}
        </button>
        {joinError && (
          <TicketError id="join-error" alert>
            {joinError}
          </TicketError>
        )}
      </form>
    </>
  );

  return <Ticket labelledBy="home-headline" body={body} stub={stub} stubId="join" stubLabelledBy="join-heading" />;
}
