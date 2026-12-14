import { Link } from 'react-router-dom';
import { SitePage } from '../components/SitePage';
import { EntryTicket } from '../components/EntryTicket';
import { SampleRound } from '../components/SampleRound';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { LOCATIONS } from '../data/locations';

const SECTION = 'mx-auto max-w-[1248px] pt-[clamp(88px,11vw,152px)]';
const HEADING = 'text-[length:clamp(2.5rem,5vw,4rem)] leading-[0.95] font-[850] font-stretch-[66%] text-balance';
const LEAD = 'mt-4 max-w-[60ch] text-[17px] leading-[1.5] text-quiet';
const LINK =
  'rounded-control underline underline-offset-[5px] hover:decoration-2 focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-focus';

// The rules page's table, in the same words (HowToPlay.jsx).
const OUTCOMES = [
  { when: 'The Spy gets the most votes, with no tie', points: 'Everyone who voted for the Spy scores 1 point', winner: 'Players win' },
  { when: 'Someone else gets the most votes, the top spot is tied, or nobody votes', points: 'The Spy scores 1 point', winner: 'Spy wins' },
  { when: 'The Spy guesses the location correctly', points: 'The Spy scores 1 point', winner: 'Spy wins' },
  { when: 'The Spy guesses the location wrong', points: 'Nobody scores', winner: 'Players win' },
  { when: 'The Spy leaves the game mid-round', points: 'Nobody scores', winner: 'Players win' },
];

export default function Home() {
  useDocumentTitle('Placeless: a free spy game for friends');

  // The close at the foot of the page sends the player back to the ticket's name field.
  const goToCreate = () => document.getElementById('create-name')?.focus();

  return (
    <SitePage>
      <div className="mx-auto w-full max-w-[1440px] px-[clamp(16px,6.5vw,96px)] pt-4 pb-4">
        <EntryTicket />

        <p className="mx-auto mt-14 max-w-[1248px] text-[14px] leading-[1.6] text-quiet">
          <b className="font-[650] text-on-counter">Terms.</b> One Spy per round. Everyone else gets the
          same place. Roles are dealt by the server, and each phone is sent only its own. Free for good, no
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
          <ul className="mt-9 columns-2 gap-x-6 min-[600px]:columns-3 min-[980px]:columns-4 min-[1100px]:columns-5">
            {LOCATIONS.map((place) => (
              <li key={place} className="break-inside-avoid py-1 text-[20px] leading-[1.2] font-bold font-stretch-[75%]">
                {place}
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="wins-heading" className={SECTION}>
          <h2 id="wins-heading" className={HEADING}>
            Who wins a round
          </h2>
          <ul className="mt-9 grid gap-1.5">
            {OUTCOMES.map((outcome) => (
              <li
                key={outcome.when}
                className="grid gap-1 rounded-control bg-row px-4 py-3.5 min-[760px]:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_7.5rem] min-[760px]:items-baseline min-[760px]:gap-6 min-[760px]:px-5"
              >
                <span className="text-body-lg">{outcome.when}</span>
                <span className="text-body text-quiet">{outcome.points}</span>
                <span className="text-label uppercase min-[760px]:text-right">{outcome.winner}</span>
              </li>
            ))}
          </ul>
          <p className={LEAD}>
            Points carry over from round to round. After the last round, the player with the most points wins, and
            tied players share the win.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4">
            <button
              type="button"
              onClick={goToCreate}
              className="press min-h-[54px] cursor-pointer rounded-control border-3 border-outline-quiet px-6 text-body-lg font-extrabold text-on-counter hover:bg-row-hover focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-focus"
            >
              Create a room
            </button>
            <Link to="/play/how-to-play" className={`${LINK} text-body-lg`}>
              Read the full rules
            </Link>
          </div>
        </section>
      </div>
    </SitePage>
  );
}
