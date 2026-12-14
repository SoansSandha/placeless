import { PlayerMenu } from './PlayerMenu';

// The players, in the Ticket stubs look (DESIGN.md → "Player rows and tiles"): a row
// each on a phone, a board of tiles from 760px. Status is always printed as words
// ("You", "Host", "Wants a vote", "Your pick", "Away"); colour only repeats it. A vote
// request and your pick in a vote are lit yellow, the vote's colour; an away player
// goes flat and pale. Rows appear and leave in place, with no entrance animation.

function points(score) {
  return score === 1 ? '1 pt' : `${score ?? 0} pts`;
}

const ROW_SHAPE =
  'flex min-h-[52px] items-center gap-3 rounded-control px-4 py-1.5 min-[760px]:min-h-[78px] min-[760px]:items-start min-[760px]:px-3.5 min-[760px]:pt-[13px] min-[760px]:pb-3';
// A roster goes back to rows from 1024px, in the narrow column beside the Locations list.
const ROSTER_ROW =
  'min-[1024px]:min-h-[52px] min-[1024px]:items-center min-[1024px]:px-4 min-[1024px]:pt-1.5 min-[1024px]:pb-1.5';

function PlayerRow({ player, isMe, lit, picked, votedFor, showPoints, roster, onMakeHost, onPick }) {
  const away = player.is_away;
  const tags = [
    isMe && 'You',
    player.is_host && 'Host',
    lit && 'Wants a vote',
    picked && 'Your pick',
    votedFor && 'Your vote',
    away && 'Away',
  ]
    .filter(Boolean)
    .join(' · ');
  const filled = lit || picked;
  const paper = filled ? 'bg-yellow text-ink' : away ? 'bg-row-away text-quiet' : 'bg-row text-on-counter';
  const quiet = filled ? 'text-ink' : 'text-quiet';
  const shape = roster ? `${ROW_SHAPE} ${ROSTER_ROW}` : ROW_SHAPE;

  const content = (
    <>
      <div
        className={`min-w-0 flex-1 min-[760px]:flex min-[760px]:h-full min-[760px]:flex-col min-[760px]:justify-between min-[760px]:gap-1.5 ${
          roster ? 'min-[1024px]:block min-[1024px]:h-auto' : ''
        }`}
      >
        <p className="truncate text-body-lg min-[760px]:text-[19px]">{player.username}</p>
        {tags && <p className={`text-small ${quiet}`}>{tags}</p>}
      </div>
      {showPoints && (
        <p
          className={`text-serial font-stretch-[70%] tabular-nums min-[760px]:pt-1 ${roster ? 'min-[1024px]:pt-0' : ''} ${quiet}`}
        >
          {points(player.score)}
        </p>
      )}
    </>
  );

  // In a vote every other player's row is a button; picking one only arms your stub's
  // confirm, so nothing is sent from here.
  if (onPick) {
    return (
      <li className="flex">
        <button
          type="button"
          aria-pressed={picked}
          onClick={(event) => onPick(player.id, event)}
          className={`press w-full cursor-pointer text-left focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus ${shape} ${paper} ${
            filled ? '' : 'hover:bg-row-hover'
          }`}
        >
          {content}
        </button>
      </li>
    );
  }

  return (
    <li className={`transition-colors duration-200 ${shape} ${paper}`}>
      {content}
      {onMakeHost && <PlayerMenu playerName={player.username} onMakeHost={() => onMakeHost(player.id)} />}
    </li>
  );
}

/**
 * `showPoints` is off in the lobby, where every score is 0. `onMakeHost` gives the host
 * a menu on every other player's row; an away player can't run the game, so their row
 * has none. `onPick(playerId, event)` makes every other player's row a button (the
 * vote); `pickedId` is lit as "Your pick" and `votedForId` is tagged "Your vote".
 * `roster` keeps rows instead of tiles from 1024px, for the round's narrow column.
 */
export function PlayerBoard({
  players,
  meId,
  showVoteRequests = false,
  showPoints = true,
  roster = false,
  onMakeHost = null,
  onPick = null,
  pickedId = null,
  votedForId = null,
}) {
  return (
    <div>
      {/* From 760px a perforation, not a hairline, divides the vote bar from the board. */}
      <span
        aria-hidden="true"
        className="hidden h-2 perforation-x [--hole-pitch:14px] [--hole-radius:3px] min-[760px]:block"
      />
      <ul
        aria-label="Players"
        className={`grid gap-1.5 min-[760px]:mt-4 min-[760px]:grid-cols-[repeat(auto-fill,minmax(176px,1fr))] min-[760px]:gap-2 ${
          roster ? 'min-[1024px]:grid-cols-1 min-[1024px]:gap-1.5' : ''
        }`}
      >
        {players.map((player) => {
          const isMe = player.id === meId;
          const canHandOver = onMakeHost && !isMe && !player.is_host && !player.is_away;
          return (
            <PlayerRow
              key={player.id}
              player={player}
              isMe={isMe}
              lit={showVoteRequests && player.wants_vote && !player.is_away}
              picked={player.id === pickedId}
              votedFor={player.id === votedForId}
              showPoints={showPoints}
              roster={roster}
              onMakeHost={canHandOver ? onMakeHost : null}
              onPick={onPick && !isMe ? onPick : null}
            />
          );
        })}
      </ul>
    </div>
  );
}
