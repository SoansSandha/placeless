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
        <div className="mx-auto max-w-[1248px] pt-[clamp(24px,5vw,64px)]">
          <div className="max-w-[440px]">
            <h1 className="text-headline font-stretch-[66%] text-balance">This page doesn’t exist</h1>
            <p className="mt-4 text-body-lg font-medium text-pretty text-quiet">
              Looking for a room? Type the code your host shared.
            </p>

            <CodeStub idPrefix="lost-code" className="mt-10" />

            <p className="mt-10 text-body">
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
