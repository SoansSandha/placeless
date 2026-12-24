import { RoomHead } from './RoomBar';

// From 760px: the main column beside your stub's column. From 1024px, a frame with
// `beside` splits the main column under the room's head: the status, the actions and
// the players on the left, the beside column in the middle. Its gaps stay narrower, so
// the middle column keeps room for three columns of places when the stub widens.
const WIDE = `min-[760px]:grid min-[760px]:grid-cols-[minmax(0,1fr)_290px] min-[760px]:grid-rows-[auto_auto_auto_auto_1fr] min-[760px]:gap-x-8 min-[760px]:pb-12 min-[760px]:[grid-template-areas:'head_side''notice_side''status_side''actions_side''main_side']`;
const TWO_COLUMNS = 'min-[1100px]:grid-cols-[minmax(0,1fr)_340px] min-[1100px]:gap-x-12';
const THREE_COLUMNS = `min-[1024px]:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)_290px] min-[1024px]:[grid-template-areas:'head_head_side''notice_notice_side''status_beside_side''actions_beside_side''main_beside_side'] min-[1100px]:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)_340px] min-[1100px]:gap-x-10`;

/**
 * The frame every phase of the game room shares (DESIGN.md → Layout): the room's head,
 * an error if an action failed, the status line, the players, what you can do, and your
 * stub. Only what the stub holds changes from phase to phase.
 *
 * Phone (< 760px): one column, max 480px, in the order things happen. The actions and
 * your stub are docked together at the bottom of the screen; the players scroll under
 * them. From 760px: the players are a board in the main column, with the status line
 * and the actions above it, and your stub sits in a sticky side column (290px, 340px
 * from 1100px).
 *
 * `status`, `actions` and `stub` are optional. Without a stub the frame is a single
 * column: the screens not yet rebuilt in the new look sit in it that way.
 *
 * `beside` (the round's Locations list) opens a third column on laptops (from 1024px):
 * who on the left (the status, the actions and the players, narrowed to a column of
 * rows), where in the middle, and you on the right. Below 1024px it isn't shown. It
 * comes last in the page, so the keyboard reaches your stub before the list of places.
 */
export function RoomFrame({ game, status, actions, stub, beside, children }) {
  const docked = Boolean(actions || stub);
  // The lobby's status line is the second line of its head, so it sits close under it.
  const statusGap = game.phase === 'lobby' ? 'min-[760px]:pt-2' : 'min-[760px]:pt-6';
  let layout = 'pb-20';
  if (stub) layout = `${WIDE} ${beside ? THREE_COLUMNS : TWO_COLUMNS}`;

  return (
    <div
      className={`mx-auto flex w-full max-w-[480px] flex-grow flex-col font-archivo min-[760px]:max-w-[1240px] min-[760px]:px-7 min-[1100px]:px-10 ${layout}`}
    >
      <RoomHead game={game} className="px-5 min-[760px]:px-0 min-[760px]:[grid-area:head]" />

      <div className="flex flex-col min-[760px]:[grid-area:notice]">
        {/* A notice, not coral: coral means you and your secret. Under the room bar,
            where your docked stub can't hide it. */}
        {game.actionError && (
          <p
            role="alert"
            className="mx-5 mb-3 rounded-control bg-row px-4 py-3 text-body font-bold text-on-counter min-[760px]:mx-0 min-[760px]:mt-5 min-[760px]:mb-0"
          >
            {game.actionError}
          </p>
        )}
      </div>

      {status && (
        // From 760px the actions sit between the status and the board; without them the
        // status keeps that gap itself.
        <div
          className={`px-5 pb-4 min-[760px]:px-0 min-[760px]:[grid-area:status] ${statusGap} ${
            actions ? 'min-[760px]:pb-0' : 'min-[760px]:pb-6'
          }`}
        >
          {status}
        </div>
      )}

      <div className={`min-[760px]:[grid-area:main] ${docked ? 'pb-6 min-[760px]:pb-0' : ''}`}>
        {children}
      </div>

      {docked && (
        // Docked on a phone; from 760px its children take their own places in the grid.
        // On a short screen (a phone held sideways, a zoomed laptop) docked, it would
        // cover most of the page, so there it scrolls with it.
        <div className="sticky bottom-0 z-10 mt-auto min-[760px]:contents [@media(max-height:500px)]:static">
          {actions && (
            <div className="relative bg-counter px-5 pt-5 pb-3 min-[760px]:bg-transparent min-[760px]:px-0 min-[760px]:pt-4 min-[760px]:pb-6 min-[760px]:[grid-area:actions]">
              {/* A perforation, not a hairline, divides the vote bar from the players. */}
              <span
                aria-hidden="true"
                className="perforation-x absolute inset-x-5 top-1.5 h-2 [--hole-pitch:14px] [--hole-radius:3px] min-[760px]:hidden"
              />
              {actions}
            </div>
          )}
          {stub && (
            <div className="min-[760px]:sticky min-[760px]:top-6 min-[760px]:mt-6 min-[760px]:self-start min-[760px]:[grid-area:side]">
              {stub}
            </div>
          )}
        </div>
      )}

      {/* Its first line sits level with the status line's. */}
      {beside && <div className="hidden min-[1024px]:block min-[1024px]:pt-6 min-[1024px]:[grid-area:beside]">{beside}</div>}
    </div>
  );
}
