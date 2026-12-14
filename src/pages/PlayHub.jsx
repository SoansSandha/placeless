import { useLocation } from 'react-router-dom';
import { SitePage } from '../components/SitePage';
import { EntryTicket } from '../components/EntryTicket';
import { TICKET_PAGE } from '../components/ticketStyles';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

/**
 * Play: the homepage's ticket on its own, for anyone sent here to start or join a game
 * (the rules page, leaving a room, a closed room).
 */
export default function PlayHub() {
  useDocumentTitle('Play · Placeless');
  // A name typed on the invite ticket comes along when the player starts a room instead.
  const carriedName = useLocation().state?.name;

  return (
    <SitePage>
      <div className={TICKET_PAGE}>
        <EntryTicket initialName={carriedName} />
      </div>
    </SitePage>
  );
}
