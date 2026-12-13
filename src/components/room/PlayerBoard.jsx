import { PlayerMenu } from './PlayerMenu';

// The players, in the Ticket stubs look (DESIGN.md → "Player rows and tiles"): a row
// each on a phone, a board of tiles from 760px. Status is always printed as words
// ("You", "Host", "Wants a vote", "Away"); colour only repeats it. A vote request is lit
// yellow, the vote's colour; an away player goes flat and pale. Rows appear and leave
// in place, with no entrance animation.

function points(score) {
  return score === 1 ? '1 pt' : `${score ?? 0} pts`;
}

function PlayerRow({ player, isMe, lit, showPoints, onMakeHost }) {
  const away = player.is_away;
  const tags = [isMe && 'You', player.is_host && 'Host', lit && 'Wants a vote', away && 'Away']
    .filter(Boolean)
    .join(' · ');
  const paper = lit ? 'bg-yellow text-ink' : away ? 'bg-row-away text-quiet' : 'bg-row text-on-counter';
  const quiet = lit ? 'text-ink' : 'text-quiet';

  return (
    <li
      className={`flex min-h-[52px] items-center gap-3 rounded-control px-4 py-1.5 transition-colors duration-200 min-[760px]:min-h-[78px] min-[760px]:items-start min-[760px]:px-3.5 min-[760px]:pt-[13px] min-[760px]:pb-3 ${paper}`}
    >
      <div className="min-w-0 flex-1 min-[760px]:flex min-[760px]:h-full min-[760px]:flex-col min-[760px]:justify-between min-[760px]:gap-1.5">
        <p className="truncate text-body-lg min-[760px]:text-[19px]">{player.username}</p>
        {tags && <p className={`text-small ${quiet}`}>{tags}</p>}
      </div>
      {showPoints && (
        <p className={`text-serial font-stretch-[70%] tabular-nums min-[760px]:pt-1 ${quiet}`}>
          {points(player.score)}
        </p>
      )}
      {onMakeHost && <PlayerMenu playerName={player.username} onMakeHost={() => onMakeHost(player.id)} />}
    </li>
  );
}

/**
 * `showPoints` is off in the lobby, where every score is 0. `onMakeHost` gives the host
 * a menu on every other player's row; an away player can't run the game, so their row
 * has none.
 */
export function PlayerBoard({ players, meId, showVoteRequests = false, showPoints = true, onMakeHost = null }) {
  return (
    <div>
      {/* From 760px a perforation, not a hairline, divides the vote bar from the board. */}
      <span
        aria-hidden="true"
        className="hidden h-2 perforation-x [--hole-pitch:14px] [--hole-radius:3px] min-[760px]:block"
      />
      <ul
        aria-label="Players"
        className="grid gap-1.5 min-[760px]:mt-4 min-[760px]:grid-cols-[repeat(auto-fill,minmax(176px,1fr))] min-[760px]:gap-2"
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
              showPoints={showPoints}
              onMakeHost={canHandOver ? onMakeHost : null}
            />
          );
        })}
      </ul>
    </div>
  );
}
