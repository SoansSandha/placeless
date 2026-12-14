import { useEffect, useRef, useState } from 'react';
import { useRoom } from '../hooks/useRoom';
import { getSavedName } from '../lib/player';
import { CodeInput, CODE_LENGTH } from './CodeInput';
import { INK } from './room/stubButtons';

// The homepage ticket's number. Decoration, so screen readers skip it; the sample stub
// further down carries the same number.
const SERIAL = '004217';

const LABEL = 'mb-2 block text-[15px] leading-[1.4] font-bold';
const INPUT =
  'h-[58px] w-full rounded-control border-3 border-ink bg-white px-4 text-[19px] font-semibold text-ink caret-ink focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-ink';
const BUTTON = `${INK} min-h-[58px] rounded-control border-3 px-7 text-[19px] leading-[1.1] font-extrabold focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-ink`;

// Printed on stock, so in ink like everything else on the paper (DESIGN.md → Inputs).
function TicketError({ id, children, alert = false }) {
  return (
    <p id={id} role={alert ? 'alert' : undefined} className="mt-2 text-small font-bold text-ink">
      {children}
    </p>
  );
}

function PrintedField({ label, children }) {
  return (
    <div className="border-t-3 border-dotted border-ink pt-2.5">
      <dt className="text-label uppercase text-ink-on-stock">{label}</dt>
      <dd className="mt-1 text-value font-stretch-[75%]">{children}</dd>
    </div>
  );
}

/**
 * The homepage ticket. The coral body creates a room; the perforated yellow stub joins
 * one with a code. Each half has its own name field, kept in step, so each works on its
 * own: Enter does what's beside it, and nobody joining presses Create by mistake.
 * From 980px the ticket lies on its side, slightly askew; below, it stands upright with
 * the stub under a horizontal tear line.
 */
export function EntryTicket() {
  const { createRoom, joinRoom, loading, creating, joining, failure, clearFailure } = useRoom();
  const [name, setName] = useState(getSavedName);
  const [code, setCode] = useState(() => Array(CODE_LENGTH).fill(''));
  const createNameRef = useRef(null);
  const joinNameRef = useRef(null);
  const codeRef = useRef(null);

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

  return (
    // The notches clip box-shadow, so the ticket's shadow comes from this wrapper.
    <div className="mx-auto grid max-w-[1248px] text-ink drop-shadow-ticket min-[980px]:-rotate-[1.2deg] min-[980px]:grid-cols-[minmax(0,900fr)_minmax(300px,348fr)]">
      <section
        aria-labelledby="home-headline"
        className="relative col-start-1 row-start-1 rounded-tl-ticket bg-coral px-[clamp(24px,4.2vw,60px)] pt-16 pb-[clamp(40px,4vw,56px)] notch-x [--notch-at:100%] [--notch-radius:22px] max-[980px]:rounded-tr-ticket min-[980px]:col-start-1 min-[980px]:rounded-bl-ticket min-[980px]:pt-[clamp(40px,4vw,56px)] min-[980px]:notch-y"
      >
        <span
          aria-hidden="true"
          className="absolute top-6 right-6 text-[20px] leading-none font-bold font-stretch-[70%] tracking-[0.06em] text-ink-on-stock tabular-nums min-[980px]:top-7 min-[980px]:right-8"
        >
          No {SERIAL}
        </span>
        <h1
          id="home-headline"
          className="text-display font-stretch-[66%] text-balance min-[980px]:text-wrap"
        >
          <span className="min-[980px]:block">Everyone knows</span>{' '}
          <span className="min-[980px]:block">where you are.</span>{' '}
          <span className="min-[980px]:block">Except one of you.</span>
        </h1>
        <dl className="mt-9 grid grid-cols-2 gap-x-7 gap-y-4 min-[980px]:grid-cols-[repeat(3,minmax(0,1fr))_minmax(0,1.6fr)]">
          <PrintedField label="Location">Secret</PrintedField>
          <PrintedField label="Players">3–15</PrintedField>
          <PrintedField label="Price">Free</PrintedField>
          <PrintedField label="Where">On a call or at one table</PrintedField>
        </dl>
        <form onSubmit={handleCreate} noValidate className="mt-9">
          <label htmlFor="create-name" className={LABEL}>
            Your name
          </label>
          <div className="flex flex-col gap-3 min-[980px]:flex-row">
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
              className={`${INPUT} min-[980px]:w-[340px]`}
            />
            <button id="create-room" type="submit" aria-disabled={loading} className={`${BUTTON} min-[980px]:shrink-0`}>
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
      </section>

      {/* The tear line between the body and the stub, punched through both papers. It
          sits outside the stub, whose notch mask would clip its other half. */}
      <span
        aria-hidden="true"
        className="pointer-events-none z-10 col-start-1 row-start-2 mx-[26px] h-3.5 -translate-y-1/2 self-start perforation-x holes-counter [--hole-radius:4.5px] [--hole-pitch:22px] min-[980px]:col-start-2 min-[980px]:row-start-1 min-[980px]:mx-0 min-[980px]:my-[26px] min-[980px]:h-auto min-[980px]:w-3.5 min-[980px]:-translate-x-1/2 min-[980px]:translate-y-0 min-[980px]:self-stretch min-[980px]:justify-self-start min-[980px]:perforation-y"
      />

      <section
        id="join"
        aria-labelledby="join-heading"
        className="relative col-start-1 row-start-2 rounded-br-ticket bg-yellow px-[clamp(24px,3vw,44px)] pt-12 pb-[88px] notch-x [--notch-at:0%] [--notch-radius:22px] max-[980px]:rounded-bl-ticket min-[980px]:col-start-2 min-[980px]:row-start-1 min-[980px]:rounded-tr-ticket min-[980px]:pt-[clamp(40px,4vw,56px)] min-[980px]:notch-y"
      >
        <h2
          id="join-heading"
          className="text-[length:clamp(2.75rem,4vw,3.5rem)] leading-[0.95] font-[850] font-stretch-[66%]"
        >
          <span className="min-[980px]:block">Got a</span> code?
        </h2>
        <p id="join-hint" className="mt-3.5 max-w-[30ch] text-[16px] leading-[1.45] text-ink-on-stock">
          Type the code your host read out: four letters or numbers.
        </p>
        <form onSubmit={handleJoin} noValidate className="mt-6">
          <CodeInput
            ref={codeRef}
            idPrefix="join-code"
            value={code}
            onChange={editCode}
            invalid={Boolean(codeError)}
            describedBy={codeError ? 'join-hint join-code-error' : 'join-hint'}
          />
          {codeError && <TicketError id="join-code-error">{codeError}</TicketError>}
          <label htmlFor="join-name" className={`${LABEL} mt-5`}>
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
            className={INPUT}
          />
          {joinNameError && <TicketError id="join-name-error">{joinNameError}</TicketError>}
          <button type="submit" aria-disabled={loading} className={`${BUTTON} mt-3.5 w-full`}>
            {joining ? 'Joining…' : 'Join the room'}
          </button>
          {joinError && (
            <TicketError id="join-error" alert>
              {joinError}
            </TicketError>
          )}
        </form>
        <span
          aria-hidden="true"
          className="absolute bottom-8 left-[clamp(24px,3vw,44px)] text-[20px] leading-none font-bold font-stretch-[70%] tracking-[0.06em] text-ink-on-stock tabular-nums"
        >
          No {SERIAL}
        </span>
      </section>
    </div>
  );
}
