/**
 * Inline view shown in the Reddit feed. MUST stay tiny and fast (no heavy deps).
 * Judges want: game name, date, short description, stats, one clear "Play" button.
 *
 * TODO(Member B): a blurred/cropped teaser of today's photo, "N players today", your streak, "Done ✓" state.
 *  (Needs data: either fetch /api/init here, or ask Member A for a lighter /api/splash endpoint.)
 */
import './styles/index.css';

import { context, requestExpandedMode } from '@devvit/web/client';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { GAME_NAME } from '../shared/game';

export const Splash = () => (
  <div className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center">
    <h1 className="text-3xl font-black">{GAME_NAME}</h1>
    <p className="text-neutral-600 dark:text-neutral-300">
      One photo. Guess when and where it was taken. 5 tries.
    </p>
    <button className="btn-primary" onClick={(e) => requestExpandedMode(e.nativeEvent, 'game')}>
      Play today's photo
    </button>
    {context.username && <p className="text-xs text-neutral-500">Playing as u/{context.username}</p>}
  </div>
);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Splash />
  </StrictMode>
);
