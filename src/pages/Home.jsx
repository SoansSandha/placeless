import { Link } from 'react-router-dom';
import { SitePage } from '../components/SitePage';
import { EntryTicket } from '../components/EntryTicket';
import { SampleRound } from '../components/SampleRound';
import { OutcomeBoard } from '../components/OutcomeBoard';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { LOCATIONS } from '../data/locations';

const SECTION = 'mx-auto max-w-[1248px] pt-[clamp(88px,11vw,152px)]';
const HEADING = 'text-headline font-stretch-[66%] text-balance';
const LEAD = 'mt-4 max-w-[60ch] text-body-lg font-medium text-quiet';
// A standalone link: its ::after reaches 8px above and below, so a thumb can hit it
// without the text growing.
const LINK =
  'rounded-control underline underline-offset-[5px] hover:decoration-2 focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-focus relative after:absolute after:-inset-y-2 after:inset-x-0';

export default function Home() {
  useDocumentTitle('Placeless: a free spy game for friends');

  return (
    <SitePage>
      <div className="mx-auto w-full max-w-[1440px] px-[clamp(16px,6.5vw,96px)] pt-4 pb-4">
        <EntryTicket />

        <p className="relative mx-auto mt-14 max-w-[1248px] text-small text-quiet">
          <b className="font-[650] text-on-counter">Terms.</b> One Spy per round. Everyone else gets the
          same location. Roles are dealt by the server, and each phone is sent only its own. Free for good, no
          accounts, no ads.
        </p>

        <div className={SECTION}>
          <SampleRound headingClass={HEADING} leadClass={LEAD} />
        </div>

        <section aria-labelledby="places-heading" className={SECTION}>
          <h2 id="places-heading" className={HEADING}>
            The {LOCATIONS.length} locations
          </h2>
          <p className={LEAD}>
            One is picked at random each round. Everyone can open this list during a round, so reading it gives
            nothing away.
          </p>
          {/* Set as one block of display type, with a punched hole before each name. The list
              hangs out to the left and is clipped there, so a line never starts with a hole. */}
          <div className="mt-9 overflow-x-clip">
            <ul className="-ml-8 flex flex-wrap gap-y-1.5 min-[760px]:-ml-10 min-[760px]:gap-y-2.5">
              {LOCATIONS.map((place) => (
                <li
                  key={place}
                  className="flex items-center text-value font-stretch-[75%] before:mx-3 before:size-2 before:perforation-x before:[--hole-pitch:8px] before:[--hole-radius:3px] min-[760px]:text-title min-[760px]:font-stretch-[66%] min-[760px]:before:mx-4"
                >
                  {place}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section aria-labelledby="wins-heading" className={SECTION}>
          <h2 id="wins-heading" className={HEADING}>
            Who wins a round?
          </h2>
          <OutcomeBoard className="mt-9" />
          <p className={LEAD}>
            Points carry over from round to round. After the last round, the player with the most points wins, and
            tied players share the win.
          </p>
          <p className="mt-6">
            <Link to="/play/how-to-play" className={`${LINK} text-body-lg`}>
              Read the full rules
            </Link>
          </p>
        </section>

        {/* The page closes on a second, shorter ticket, so nobody scrolls back up to start. */}
        <div className={SECTION}>
          <EntryTicket compact idPrefix="close-" />
        </div>
      </div>
    </SitePage>
  );
}
