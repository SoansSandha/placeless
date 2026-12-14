import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { loadGameRoom, preloadRoom } from './lib/deferred'

const root = createRoot(document.getElementById('root'))
const render = () =>
  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  )

// On a room's own address (an invite link, a refresh mid-game) index.html has already
// asked for the room's files (vite.config.js). Rendering once they're in shows the room
// in one pass, with no fallback for React to hold it behind. If a file failed, the
// room's route says so.
if (window.location.pathname.startsWith('/room/')) loadGameRoom().then(render, render)
else render()

// Once the page has loaded, the room and the client download in the background, so
// creating or joining a room rarely waits for them.
preloadRoom()
