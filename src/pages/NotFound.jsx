import { Link } from 'react-router-dom';
import { SitePage } from '../components/SitePage';
import { CodeStub } from '../components/CodeStub';
import { TICKET_PAGE } from '../components/ticketStyles';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

// A standalone link: its ::after reaches 8px above and below, so a thumb can hit it
// without the text growing.
const LINK =
  'rounded-control underline underline-offset-[5px] hover:decoration-2 focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-focus relative after:absolute after:-inset-y-2 after:inset-x-0';

// Most people who land on a wrong URL were trying to reach a room, so the page offers
// the code boxes straight away instead of only a link home.
export default function NotFound() {
  useDocumentTitle('Page not found · Placeless');

  return (
    <SitePage>
      <div className={TICKET_PAGE}>
        {/* From 980px the stub stands beside the words, where the entry ticket has its stub. */}
        <div className="mx-auto grid max-w-[1248px] grid-cols-[minmax(0,440px)] pt-[clamp(24px,5vw,64px)] min-[980px]:grid-cols-[minmax(0,1fr)_440px] min-[980px]:grid-rows-[auto_1fr] min-[980px]:gap-x-16">
          <div>
            <h1 className="text-headline font-stretch-[66%] text-balance min-[980px]:text-display">
              This page doesn’t exist
            </h1>
            <p className="mt-4 text-body-lg font-medium text-pretty text-quiet min-[980px]:mt-6">
              Looking for a room? Type the code your host shared.
            </p>
          </div>

          <CodeStub
            idPrefix="lost-code"
            className="mt-10 min-[980px]:col-start-2 min-[980px]:row-span-2 min-[980px]:row-start-1 min-[980px]:mt-0"
          />

          <p className="mt-10 text-body min-[980px]:mt-8">
            <Link to="/" className={LINK}>
              Back to home
            </Link>
          </p>
        </div>
      </div>
    </SitePage>
  );
}
