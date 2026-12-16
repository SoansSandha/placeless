// The Supabase client and the game room are about half of the site's JavaScript, and no
// site page needs either to show itself. So they're built into files of their own: the
// site pages show without them, and they download once a page has loaded, ready for
// whoever creates or joins a room. Whatever needs them first awaits the same import;
// the browser fetches each file once.
export const loadClient = () => import('./supabase');

// The room's module once its file has loaded, so the route can render the room at once
// instead of suspending (see App).
let gameRoom = null;

export const loadGameRoom = () =>
  import('../pages/GameRoom').then((module) => {
    gameRoom = module;
    return module;
  });

export const loadedGameRoom = () => gameRoom;

// Starts both downloads after the page's own load, so they don't hold up the page or
// its font. A failure is ignored here: it shows where the file is needed.
export function preloadRoom() {
  const start = () => {
    loadClient().catch(() => {});
    loadGameRoom().catch(() => {});
  };
  if (document.readyState === 'complete') start();
  else window.addEventListener('load', start, { once: true });
}
