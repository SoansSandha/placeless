import process from 'node:process'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Vercel sets VERCEL_GIT_COMMIT_SHA on every build. Baking it into the bundle lets
// the footer show exactly which commit is live, so a deploy can be confirmed even
// when a release forgets to bump package.json. Local builds have none and show only
// the version.
const commitSha = process.env.VERCEL_GIT_COMMIT_SHA || ''

// The game room and the Supabase client are files of their own (src/lib/deferred.js),
// which a page normally asks for only once the main file has run. On a room's own
// address (an invite link, a refresh mid-game) that would cost a round trip, so
// index.html asks for them alongside the main file there. Their names are hashed, so
// they're written in at build time.
function preloadRoomOnRoomPages() {
  let base = '/'
  return {
    name: 'placeless:preload-room',
    apply: 'build',
    configResolved(config) {
      base = config.base
    },
    transformIndexHtml: {
      order: 'post',
      handler(html, { bundle }) {
        const chunks = Object.values(bundle ?? {}).filter((file) => file.type === 'chunk')
        const room = chunks.find((chunk) => chunk.facadeModuleId?.endsWith('/src/pages/GameRoom.jsx'))
        if (!room) throw new Error('preload-room: no chunk for src/pages/GameRoom.jsx')
        const entry = chunks.find((chunk) => chunk.isEntry)
        const files = [room.fileName, ...room.imports.filter((name) => name !== entry?.fileName)]
        const hrefs = JSON.stringify(files.map((name) => base + name))
        return [
          {
            tag: 'script',
            // First in <head>: an inline script waits for any stylesheet above it.
            injectTo: 'head-prepend',
            children: `if (location.pathname.startsWith('/room/')) for (const href of ${hrefs}) { const link = document.createElement('link'); link.rel = 'modulepreload'; link.href = href; document.head.append(link); }`,
          },
        ]
      },
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    preloadRoomOnRoomPages(),
  ],
  define: {
    'import.meta.env.VITE_COMMIT_SHA': JSON.stringify(commitSha),
  },
})
