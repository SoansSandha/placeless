import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { nameMaxLength, useRoom } from '../hooks/useRoom';
import { useRoomPreview } from '../hooks/useRoomPreview';
import { getSavedName } from '../lib/player';
import { PrintedField, Ticket, TicketError, TicketFacts, TicketFields } from './Ticket';
import { TICKET_BUTTON, TICKET_INPUT, TICKET_LABEL } from './ticketStyles';

// A standalone link: its ::after reaches 8px above and below, so a thumb can hit it
// without the text growing.
const LINK =
  'rounded-control underline underline-offset-[4px] hover:decoration-2 focus-visible:outline-3 focus-visible:outline-offset-3 relative after:absolute after:-inset-y-2 after:inset-x-0';

// The room's own terms, printed where the entry ticket prints the game's. While they load
// each value is a dash, so the fields don't move when they arrive.
function RoomFields({ preview }) {
  const ready = preview.status === 'ready';
  const room = ready ? preview.room : null;
  const players = ready ? preview.players : [];
  const host = players.find((player) => player.is_host);
  const here = players.filter((player) => !player.is_away).length;
  const value = (text) => (ready ? text : '–');

  return (
    <TicketFields>
      <PrintedField label="Players">{value(`${here} in`)}</PrintedField>
      <PrintedField label="Rounds">{value(room?.round_count)}</PrintedField>
      <PrintedField label="Round length">{value(`${room?.timer_duration} min`)}</PrintedField>
      <PrintedField label="Host">{value(host?.username ?? 'Nobody yet')}</PrintedField>
    </TicketFields>
  );
}

// Who is already in the room, printed on the stub: the faces you'd be joining.
function WhosIn({ preview }) {
  if (preview.status !== 'ready') {
    return (
      <>
        <p className="text-label uppercase text-ink-on-stock">Who’s in</p>
        <p className="mt-3 text-body-lg">
          {preview.status === 'loading' ? 'Checking the room…' : 'Nobody: this room isn’t open.'}
        </p>
      </>
    );
  }
  const { players } = preview;
  return (
    <>
      <p className="text-label uppercase text-ink-on-stock">Who’s in</p>
      {players.length > 0 ? (
        <ul className="mt-3">
          {players.map((player) => (
            <li
              key={player.username}
              className="flex items-baseline justify-between gap-3 border-t-3 border-dotted border-ink py-1.5"
            >
              <span className="min-w-0 truncate text-body-lg">{player.username}</span>
              {(player.is_host || player.is_away) && (
                <span className="shrink-0 text-label text-ink-on-stock uppercase">
                  {player.is_host ? 'Host' : 'Away'}
                </span>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-body-lg">Nobody yet.</p>
      )}
    </>
  );
}

/**
 * The ticket an invite link opens: the entry ticket with the room already chosen. The
 * coral body prints the room's own terms (who hosts, how many are in, the rounds and
 * their length) and holds only "Your name" and "Join the room", so an invited player
 * can't create a room by mistake; the stub lists who is already in. The code is printed
 * once, in the headline. Creating a new room is a small link under the ticket.
 *
 * If the room can't be read, the ticket prints the game's general terms and the code on
 * the stub instead, and joining still works. If there's no such room, it says so in
 * place of the form.
 *
 * `code` is a valid room code. `initialName` fills the name when the player brings one
 * from another ticket (else the remembered one).
 */
export function InviteTicket({ code, initialName }) {
  const { joinRoom, loading, joining, failure, clearFailure } = useRoom();
  const preview = useRoomPreview(code);
  const failed = preview.status === 'failed';
  const missing = preview.status === 'missing';
  const inProgress = preview.status === 'ready' && preview.room.status !== 'lobby';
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
        <span className="min-[980px]:block">Join room</span>{' '}
        <span className="font-mono font-bold tracking-[0.02em] min-[980px]:block">{code}</span>
      </h1>
      {failed || missing ? <TicketFacts /> : <RoomFields preview={preview} />}
      {missing && (
        <p className="mt-9 max-w-[52ch] text-body-lg">
          There’s no room {code} right now: it may have closed, or the code has a typo. Check it with your host.{' '}
          <Link to="/play/join" state={carryName} className={`${LINK} focus-visible:outline-ink`}>
            Type a different code
          </Link>
        </p>
      )}
      {inProgress && (
        <p className="mt-9 max-w-[52ch] text-body-lg">
          A game is on in this room. You can join when the host starts a new one.
        </p>
      )}
      <form onSubmit={handleJoin} noValidate className={missing ? 'hidden' : inProgress ? 'mt-5' : 'mt-9'}>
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
            maxLength={nameMaxLength(name)}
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

  // Without the room's details, the stub prints the room it admits you to.
  const stub = failed ? (
    <dl>
      <dt className="text-label uppercase text-ink-on-stock">Room</dt>
      <dd className="mt-2 font-mono text-display font-bold">{code}</dd>
    </dl>
  ) : (
    <WhosIn preview={preview} />
  );

  return (
    <>
      <Ticket labelledBy="invite-headline" body={body} stub={stub} />
      <p className="mx-auto mt-10 max-w-[1248px] text-body">
        <Link to="/play" state={carryName} className={`${LINK} focus-visible:outline-focus`}>
          Create a new room instead
        </Link>
      </p>
    </>
  );
}
