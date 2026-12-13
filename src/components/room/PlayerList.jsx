import { motion } from 'framer-motion';
import { PlayerMenu } from './PlayerMenu';
import { Points } from './Points';

function Badge({ children, tone = 'default' }) {
  const tones = {
    default: 'bg-[#f6f9fc] dark:bg-[#1c1e54] text-[#64748d] dark:text-[#8b95b8]',
    host: 'bg-[#b9b9f9] text-[#2e2b8c]',
    vote: 'bg-[#f5e9d4] dark:bg-[#2e2616] text-[#273951] dark:text-[#f5e9d4]',
  };
  return (
    <span className={`text-[11px] font-bold uppercase tracking-[1px] px-2.5 py-0.5 rounded-full ${tones[tone]}`}>
      {children}
    </span>
  );
}

const ROW = 'w-full flex items-center justify-between gap-3 px-5 py-4 rounded-2xl border-2 text-left transition-colors';
const ROW_IDLE = 'bg-white dark:bg-[#14163a] border-[#e3e8ee] dark:border-[#2a2d5c]';
// The purple border means "chosen" and nothing else: only the suspect you voted for gets it.
const ROW_SELECTED = 'bg-[#f6f9fc] dark:bg-[#1c1e54] border-[#533afd] dark:border-[#665efd]';

/**
 * Shared roster. When `onSelect` is provided, rows become buttons (used for
 * voting); `disabledIds` keeps the current player from voting for themselves and
 * `selectedId` marks the player they voted for. `onPromote` gives the host a
 * per-row menu; only the lobby passes it.
 */
export function PlayerList({
  players,
  meId,
  showScore = false,
  showVoteCall = false,
  onSelect = null,
  selectedId = null,
  onPromote = null,
  disabledIds = [],
}) {
  return (
    <ul className="space-y-3">
      {players.map((p) => {
        const isMe = p.id === meId;
        const isSelected = p.id === selectedId;
        const clickable = Boolean(onSelect) && !disabledIds.includes(p.id);
        const wantsVote = showVoteCall && p.wants_vote;
        const hasMeta = p.is_host || p.is_away || wantsVote;
        const rowClass = `${ROW} ${isSelected ? ROW_SELECTED : ROW_IDLE}`;

        // Badges sit on their own line under the name, so on a narrow phone the
        // name keeps the full width instead of being squeezed to an initial.
        const content = (
          <>
            <span className="flex items-center gap-3 min-w-0 flex-1">
              <span className="w-9 h-9 rounded-full bg-[#f6f9fc] dark:bg-[#1c1e54] flex items-center justify-center text-sm font-black text-[#533afd] shrink-0" aria-hidden="true">
                {p.username.slice(0, 1).toUpperCase()}
              </span>
              <span className="flex flex-col min-w-0">
                <span className="flex items-baseline gap-2 min-w-0">
                  <span className="font-bold text-[#0d253d] dark:text-[#eef1fb] truncate">{p.username}</span>
                  {isMe && <span className="shrink-0 text-sm font-medium text-[#64748d] dark:text-[#8b95b8]">You</span>}
                </span>
                {hasMeta && (
                  <span className="flex flex-wrap gap-1.5 mt-1">
                    {p.is_host && <Badge tone="host">Host</Badge>}
                    {p.is_away && <Badge>Away</Badge>}
                    {wantsVote && <Badge tone="vote">Wants vote</Badge>}
                  </span>
                )}
              </span>
            </span>
            <span className="flex items-center gap-2 shrink-0">
              {showScore && <Points value={p.score} className="text-sm text-[#0d253d] dark:text-[#eef1fb]" />}
              {isSelected && (
                <span className="flex items-center gap-1 text-sm font-bold text-[#533afd] dark:text-[#b9b9f9]">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={3} stroke="currentColor" className="w-4 h-4" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                  </svg>
                  Your vote
                </span>
              )}
              {onPromote && !onSelect && !isMe && !p.is_host && (
                <PlayerMenu playerName={p.username} onMakeHost={() => onPromote(p.id)} />
              )}
            </span>
          </>
        );

        return (
          <li key={p.id}>
            {clickable ? (
              <motion.button
                type="button"
                onClick={() => onSelect(p.id)}
                whileTap={{ scale: 0.97 }}
                transition={{ type: 'spring', stiffness: 300, damping: 15 }}
                className={`${rowClass} cursor-pointer hover:border-[#533afd] dark:hover:border-[#665efd]`}
              >
                {content}
              </motion.button>
            ) : (
              <div className={rowClass}>{content}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
