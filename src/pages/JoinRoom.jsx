import { useLocation, useSearchParams } from 'react-router-dom';
import { SitePage } from '../components/SitePage';
import { EntryTicket } from '../components/EntryTicket';
import { InviteTicket } from '../components/InviteTicket';
import { CODE_LENGTH } from '../components/CodeInput';
import { TICKET_PAGE } from '../components/ticketStyles';
import { codeError } from '../hooks/useRoom';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

/**
 * Join. An invite link lands here with its code (`/room/K7RD` sends anyone not yet in the
 * room to `/play/join?code=K7RD`), and gets the invite ticket: only a name to add. Without
 * a usable code it's the entry ticket with the cursor in the code boxes, holding whatever
 * part of a code the link had.
 */
export default function JoinRoom() {
  const [searchParams] = useSearchParams();
  // A name typed on the invite ticket comes along when the player types another code.
  const carriedName = useLocation().state?.name;
  const param = searchParams.get('code') ?? '';
  const inviteCode = codeError(param) ? null : param.trim().toUpperCase();

  useDocumentTitle(inviteCode ? `Join room ${inviteCode} · Placeless` : 'Join a room · Placeless');

  return (
    <SitePage>
      <div className={TICKET_PAGE}>
        {inviteCode ? (
          // Keyed by the code, so following a link to another room starts a fresh ticket.
          <InviteTicket key={inviteCode} code={inviteCode} initialName={carriedName} />
        ) : (
          <EntryTicket
            initialName={carriedName}
            initialCode={param.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, CODE_LENGTH)}
            focusCode
          />
        )}
      </div>
    </SitePage>
  );
}
