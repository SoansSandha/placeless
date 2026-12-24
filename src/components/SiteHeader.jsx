import { Link, NavLink } from 'react-router-dom';
import { ThemeSwitch } from './ThemeSwitch';

const LINK =
  'inline-flex min-h-12 items-center whitespace-nowrap rounded-control underline-offset-[5px] hover:underline aria-[current=page]:underline focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-focus';

/**
 * The top of the marketing and reading pages: the ticket mark and the wordmark, then the
 * links, inline at every width, and from 600px the theme switch (below that it is in the
 * footer, so both links fit). It sits on the counter and scrolls away with the page: no
 * bar, no blur, no menu button.
 */
export function SiteHeader() {
  // Where the entry ticket is already on the page (Home, Play, Join), the join form is
  // on its stub, so the link goes to the first code box instead of loading a page.
  const goToJoin = (event) => {
    const firstBox = document.getElementById('join-code-1');
    if (!firstBox) return;
    event.preventDefault();
    firstBox.focus();
  };

  return (
    // The page's own edges, so the wordmark lines up with the ticket under it. Under 360px
    // (the smallest phones) the words shrink a little so they still fit on one line.
    <header className="mx-auto flex w-full max-w-[1440px] items-center justify-between gap-3 px-[clamp(16px,6.5vw,96px)] py-6 font-archivo text-on-counter">
      <Link
        to="/"
        className="flex shrink-0 items-center gap-2 rounded-control text-[22px] leading-none font-extrabold font-stretch-[75%] tracking-[0.01em] focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-focus min-[360px]:text-[26px]"
      >
        {/* The homepage ticket in small, the same drawing as the favicon. */}
        <img src="/logo.svg" alt="" width="26" height="26" className="size-[26px] max-[375px]:hidden" />
        Placeless
      </Link>
      <nav
        aria-label="Main"
        className="flex items-center gap-3 text-[14px] font-[550] min-[360px]:gap-4 min-[360px]:text-[15px] min-[600px]:gap-[clamp(20px,3vw,36px)] min-[600px]:text-[16px]"
      >
        <NavLink to="/play/how-to-play" end className={LINK}>
          How to play
        </NavLink>
        {/* Kept at every width: on a phone the join form is the ticket's second half, a
            scroll away, and this jumps straight to its code boxes. */}
        <NavLink to="/play/join" end onClick={goToJoin} className={LINK}>
          Join a room
        </NavLink>
        <ThemeSwitch className="max-[600px]:hidden" />
      </nav>
    </header>
  );
}
