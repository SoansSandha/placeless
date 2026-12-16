import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { RoomBar } from './RoomBar';

// Nobody is seated yet, so the bar shows only the wordmark.
const NO_ROOM = { room: null, me: null };

// The room's page and bar as GameRoom draws them, around what stands in for the room.
// Keep the classes in step with GameRoom's, so nothing moves when the room takes over.
function RoomPlaceholder({ children }) {
  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip bg-counter text-on-counter">
      <RoomBar game={NO_ROOM} />
      <main className="flex flex-grow flex-col">{children}</main>
    </div>
  );
}

/**
 * The room before it has loaded: while its file downloads (the route's Suspense
 * fallback in App) and while GameRoom fetches the room. One component for both, so
 * the line doesn't move between them.
 */
export function RoomLoading() {
  return (
    <RoomPlaceholder>
      <p className="px-6 pt-6 text-center font-archivo text-body text-quiet min-[760px]:pt-10">
        Loading room…
      </p>
    </RoomPlaceholder>
  );
}

/**
 * The room's file couldn't be fetched: the connection dropped, or a new version of
 * Placeless replaced the file while this page was open. The browser won't fetch it
 * again until the page reloads, which fixes either.
 */
export function RoomLoadFailed() {
  useDocumentTitle('Room · Placeless');

  return (
    <RoomPlaceholder>
      <div className="mx-auto max-w-[420px] px-6 pt-6 pb-20 text-center font-archivo min-[760px]:pt-10">
        <h2 className="text-title font-stretch-[66%] text-balance">The room couldn’t load</h2>
        <p className="mt-3 text-body text-quiet">Check your connection, then reload the page.</p>
        {/* The counter carries outline buttons only; filled ones sit on paper. */}
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="press mt-8 inline-flex h-[54px] cursor-pointer items-center justify-center rounded-control border-3 border-outline-quiet px-7 text-body-lg font-extrabold text-on-counter focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-focus"
        >
          Reload
        </button>
      </div>
    </RoomPlaceholder>
  );
}
