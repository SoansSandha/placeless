import { SiteHeader } from './SiteHeader';
import { Footer } from './Footer';

/**
 * The frame of the marketing and reading pages: the counter as the ground, the site
 * header, the page, then the footer. Archivo is set here because the body is still
 * Inter until the last screen in the old look is rebuilt.
 */
export function SitePage({ children }) {
  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip bg-counter font-archivo text-on-counter selection:bg-yellow selection:text-ink">
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
