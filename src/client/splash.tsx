/**
 * Inline view shown in the Reddit feed. MUST stay tiny and fast (no heavy deps).
 * Judges want: game name, date, short description, stats, one clear "Play" button.
 *
 * TODO(Member B): animated palette teaser, "N players today", your streak, "Done ✓" state.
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
      5 words. Pick their colours. Think like the crowd.
    </p>
    <button className="btn-primary" onClick={(e) => requestExpandedMode(e.nativeEvent, 'game')}>
      Play today's palette
    </button>
    {context.username && <p className="text-xs text-neutral-500">Playing as u/{context.username}</p>}
  </div>
);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Splash />
  </StrictMode>
);
