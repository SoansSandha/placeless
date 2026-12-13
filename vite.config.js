import process from 'node:process'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Vercel sets VERCEL_GIT_COMMIT_SHA on every build. Baking it into the bundle lets
// the footer show exactly which commit is live, so a deploy can be confirmed even
// when a release forgets to bump package.json. Local builds have none and show only
// the version.
const commitSha = process.env.VERCEL_GIT_COMMIT_SHA || ''

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  define: {
    'import.meta.env.VITE_COMMIT_SHA': JSON.stringify(commitSha),
  },
})
