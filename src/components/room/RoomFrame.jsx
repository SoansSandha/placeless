import { RoomHead } from './RoomBar';

/**
 * The frame every phase of the game room shares (DESIGN.md → Layout): the room's head,
 * any notices, the status line, the players, what you can do, and your stub. Only what
 * the stub holds changes from phase to phase.
 *
 * Phone (< 760px): one column, max 480px, in the order things happen. The actions and
 * your stub are docked together at the bottom of the screen; the players scroll under
 * them. From 760px: the players are a board in the main column, with the status line
 * and the actions above it, and your stub sits in a sticky side column (290px, 340px
 * from 1100px).
 *
 * `status`, `actions` and `stub` are optional. Without a stub the frame is a single
 * column: the screens not yet rebuilt in the new look sit in it that way.
 */
export function RoomFrame({ game, notice, status, actions, stub, children }) {
  const docked = Boolean(actions || stub);

  return (
    <div
      className={`mx-auto flex w-full max-w-[480px] flex-grow flex-col font-archivo min-[760px]:max-w-[1240px] min-[760px]:px-7 min-[1100px]:px-10 ${
        stub
          ? "min-[760px]:grid min-[760px]:grid-cols-[minmax(0,1fr)_290px] min-[760px]:grid-rows-[auto_auto_auto_auto_1fr] min-[760px]:gap-x-8 min-[760px]:pb-12 min-[760px]:[grid-template-areas:'head_side''notice_side''status_side''actions_side''main_side'] min-[1100px]:grid-cols-[minmax(0,1fr)_340px] min-[1100px]:gap-x-12"
          : 'pb-20'
      }`}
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
        {/* Always on the page, so a screen reader hears it when words arrive. */}
        <p
          role="status"
          className="mx-5 mb-3 rounded-control bg-row px-4 py-3 text-body text-on-counter empty:m-0 empty:p-0 min-[760px]:mx-0 min-[760px]:mt-5 min-[760px]:mb-0 min-[760px]:empty:m-0"
        >
          {notice}
        </p>
      </div>

      {status && (
        // From 760px the actions sit between the status and the board; without them the
        // status keeps that gap itself.
        <div
          className={`px-5 pb-4 min-[760px]:px-0 min-[760px]:pt-6 min-[760px]:[grid-area:status] ${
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
        <div className="sticky bottom-0 z-10 mt-auto min-[760px]:contents">
          {actions && (
            <div className="relative bg-counter px-4 pt-5 pb-3 min-[760px]:bg-transparent min-[760px]:px-0 min-[760px]:pt-4 min-[760px]:pb-6 min-[760px]:[grid-area:actions]">
              {/* A perforation, not a hairline, divides the vote bar from the players. */}
              <span
                aria-hidden="true"
                className="perforation-x absolute inset-x-4 top-1.5 h-2 [--hole-pitch:14px] [--hole-radius:3px] min-[760px]:hidden"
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
    </div>
  );
}
