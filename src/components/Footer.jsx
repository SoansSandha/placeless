// App version shown in the footer. package.json is the single source of truth —
// bump its "version" on a release and the footer reflects it after deploy.
import { version } from '../../package.json';
import { ThemeSwitch } from './ThemeSwitch';

// The commit this build was deployed from (set by Vercel at build time; see
// vite.config.js). It changes on every deploy, so it confirms an update went live
// even if the version wasn't bumped. Empty in local builds.
const commitSha = import.meta.env.VITE_COMMIT_SHA;

const REPO = 'https://github.com/SoansSandha/placeless';

/**
 * The foot of the marketing and reading pages: the Spyfall credit, the source, and the
 * build stamp in the data face. On a phone it also holds the theme switch, which the
 * header shows from 600px. Spacing divides it from the page, not a rule.
 */
export function Footer() {
  return (
    <footer className="mx-auto w-full max-w-[1440px] px-[clamp(20px,4.5vw,64px)] pt-12 pb-[max(2rem,env(safe-area-inset-bottom))] font-archivo text-small text-quiet">
      <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">
        <p>© {new Date().getFullYear()} Placeless · Inspired by Spyfall</p>
        <p className="flex flex-wrap items-baseline gap-x-5 gap-y-1">
          {/* The ::after reaches 8px above and below, so a thumb can hit the link. */}
          <a
            href={REPO}
            target="_blank"
            rel="noopener noreferrer"
            className="relative rounded-control underline underline-offset-4 after:absolute after:-inset-y-2 after:inset-x-0 hover:text-on-counter focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-focus"
          >
            Source on GitHub
          </a>
          <span className="font-mono text-data">
            v{version}
            {commitSha && (
              <>
                {' · '}
                <a
                  href={`${REPO}/commit/${commitSha}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="The commit this build was deployed from"
                  className="rounded-control underline-offset-4 hover:text-on-counter hover:underline focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-focus"
                >
                  {commitSha.slice(0, 7)}
                </a>
              </>
            )}
          </span>
        </p>
      </div>
      <ThemeSwitch className="mt-5 w-fit min-[600px]:hidden" />
    </footer>
  );
}
