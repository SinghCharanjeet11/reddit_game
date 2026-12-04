/**
 * Local UI-only dev server: `npm run dev:client` → http://localhost:5173/game.html
 *
 * Runs the client against the in-memory mock server (src/client/api/mock.ts)
 * with Devvit's client SDK swapped for a stub, so no Reddit login is needed.
 * The real build (vite.config.ts) is untouched.
 */
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  root: 'src/client',
  publicDir: '../../public',
  plugins: [react(), tailwind()],
  define: {
    'import.meta.env.VITE_MOCK': JSON.stringify('true'),
  },
  resolve: {
    alias: {
      '@devvit/web/client': fileURLToPath(new URL('./src/client/platform/devvit-mock.ts', import.meta.url)),
    },
  },
  server: { open: '/game.html' },
});
