import { Link, NavLink, useLocation } from 'react-router-dom';
import { ThemeSwitch } from './ThemeSwitch';

const LINK =
  'inline-flex min-h-12 items-center whitespace-nowrap rounded-control underline-offset-[5px] hover:underline aria-[current=page]:underline focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-focus';

/**
 * The top of the marketing and reading pages: the wordmark, then the links and the
 * theme switch, inline at every width. It sits on the counter and scrolls away with the
 * page: no bar, no blur, no menu button.
 */
export function SiteHeader() {
  const onHome = useLocation().pathname === '/';

  // On the homepage the join form is on the ticket's stub, so the link goes to its
  // first code box instead of leaving the page.
  const goToJoin = (event) => {
    const firstBox = document.getElementById('join-code-1');
    if (!firstBox) return;
    event.preventDefault();
    firstBox.focus();
  };

  return (
    // Under 360px (the smallest phones) everything tightens a little so it still fits on
    // one line.
    <header className="mx-auto flex w-full max-w-[1440px] items-center justify-between gap-3 px-4 py-6 font-archivo text-on-counter min-[360px]:gap-4 min-[360px]:px-[clamp(20px,4.5vw,64px)]">
      <Link
        to="/"
        className="shrink-0 rounded-control text-[22px] leading-none font-extrabold font-stretch-[75%] tracking-[0.01em] focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-focus min-[360px]:text-[26px]"
      >
        Placeless
      </Link>
      <nav
        aria-label="Main"
        className="flex items-center gap-3 text-[14px] font-[550] min-[360px]:gap-4 min-[360px]:text-[15px] min-[600px]:gap-[clamp(20px,3vw,36px)] min-[600px]:text-[16px]"
      >
        <NavLink to="/play/how-to-play" end className={LINK}>
          How to play
        </NavLink>
        {/* On a phone, Join is a scroll away on the homepage, so the link makes room. */}
        {onHome ? (
          <a href="#join" onClick={goToJoin} className={`${LINK} max-[600px]:hidden`}>
            Join a room
          </a>
        ) : (
          <NavLink to="/play/join" end className={`${LINK} max-[600px]:hidden`}>
            Join a room
          </NavLink>
        )}
        <ThemeSwitch />
      </nav>
    </header>
  );
}
