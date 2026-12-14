import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ScrollToTop } from './components/ScrollToTop';
import { RoomLoading, RoomLoadFailed } from './components/room/RoomLoading';
import { loadGameRoom, loadedGameRoom } from './lib/deferred';
import Home from './pages/Home';
import PlayHub from './pages/PlayHub';
import JoinRoom from './pages/JoinRoom';
import HowToPlay from './pages/HowToPlay';
import NotFound from './pages/NotFound';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/react';

// The game room comes in a file of its own (lib/deferred.js); the site pages, where
// people arrive, stay in the main one so they show without a second request.
// Once the file is in (it's fetched in the background, and main.jsx waits for it on a
// room's address), a thenable that answers at once lets lazy() render the room in the
// same pass. Suspending would show "Loading room…" first, and React then holds the room
// back for up to 300ms after a fallback appears, delaying the room's own requests.
// If the file can't be fetched, the route says so instead of going blank.
const GameRoom = lazy(() => {
  const loaded = loadedGameRoom();
  if (loaded) return { then: (resolve) => resolve(loaded) };
  return loadGameRoom().catch((error) => {
    console.error('Error loading the game room:', error);
    return { default: RoomLoadFailed };
  });
});

function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/play" element={<PlayHub />} />
        <Route path="/play/join" element={<JoinRoom />} />
        <Route path="/play/how-to-play" element={<HowToPlay />} />
        <Route
          path="/room/:code"
          element={
            <Suspense fallback={<RoomLoading />}>
              <GameRoom />
            </Suspense>
          }
        />
        <Route path="*" element={<NotFound />} />
      </Routes>
      {/* Vercel Web Analytics + Speed Insights — invisible, only report on Vercel */}
      <Analytics />
      <SpeedInsights />
    </BrowserRouter>
  );
}

export default App;
