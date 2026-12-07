/**
 * Inline view shown in the Reddit feed. MUST stay tiny and fast (no heavy deps: no map, no game screens).
 * The shell renders at once; the teaser crop, players today, streak and "Done ✓" fill in from /api/init.
 */
import './styles/index.css';

import { context, requestExpandedMode } from '@devvit/web/client';
import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { InitResponse } from '../shared/api';
import { GAME_NAME, MAX_TRIES, REVEAL_ZOOM } from '../shared/game';
import { api } from './api/client';
import { Icon } from './components/Icon';

/** "Mon, Dec 7": the puzzle's own day (UTC), not the viewer's clock. */
const dayLabel = (day: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });

export const Splash = () => {
  const [init, setInit] = useState<InitResponse | null>(null);
  const [imgReady, setImgReady] = useState(false);

  useEffect(() => {
    api
      .init()
      .then(setInit)
      .catch(() => {
        // the splash still works without data
      });
  }, []);

  const done = !!init?.summary;
  const started = !done && (init?.tries.length ?? 0) > 0;
  const zoom = done ? 1 : REVEAL_ZOOM[0];

  return (
    <div className="mx-auto flex h-full max-w-xl items-center gap-3 overflow-hidden p-3 min-[380px]:gap-4 min-[380px]:p-4">
      <button
        type="button"
        aria-label="Open today's photo"
        className="print relative aspect-[3/4] w-[38%] max-w-44 shrink-0 overflow-hidden"
        onClick={(e) => requestExpandedMode(e.nativeEvent, 'game')}
      >
        <div className="relative h-full w-full overflow-hidden rounded-xl bg-[oklch(20%_0.02_50)]">
          {init && (
            <img
              src={init.puzzle.image}
              alt=""
              onLoad={() => setImgReady(true)}
              className={`h-full w-full object-cover transition-opacity duration-500 ${imgReady ? 'opacity-100' : 'opacity-0'} ${done ? '' : 'sepia-[0.35]'}`}
              style={{ transform: `scale(${zoom})`, transformOrigin: `${init.puzzle.focus.x * 100}% ${init.puzzle.focus.y * 100}%` }}
            />
          )}
          {!done && (
            <span className="absolute right-1.5 bottom-1.5 inline-flex items-center gap-1 rounded-full bg-black/65 px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap text-white">
              <Icon name="search" className="h-3 w-3" />
              <span className="max-[379px]:hidden">when? where?</span>
            </span>
          )}
        </div>
      </button>

      <div className="flex min-w-0 flex-1 flex-col gap-1.5 min-[380px]:gap-2">
        <h1 className="title text-[clamp(1.3rem,7vw,2.25rem)] leading-none whitespace-nowrap">{GAME_NAME}</h1>
        <p className="text-[13px] leading-snug text-muted min-[380px]:text-sm">
          {init ? `Photo #${init.puzzleNumber} · ${dayLabel(init.dayKey)}. ` : 'A daily photo. '}Guess the year and drop a pin. {MAX_TRIES} tries.
        </p>

        <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted">
          {init && init.playersToday > 0 && (
            <span className="inline-flex items-center gap-1">
              <Icon name="users" className="h-3.5 w-3.5" /> {init.playersToday.toLocaleString()} played today
            </span>
          )}
          {init && init.stats.streak > 0 && (
            <span className="inline-flex items-center gap-1">
              <Icon name="flame" className="h-3.5 w-3.5 text-cool" /> {init.stats.streak} day streak
            </span>
          )}
        </div>

        <button className="btn-primary mt-1 self-start px-5 py-2.5 whitespace-nowrap" onClick={(e) => requestExpandedMode(e.nativeEvent, 'game')}>
          {done ? (
            <>
              <Icon name="check" /> Done · {init!.summary!.score.total} pts
            </>
          ) : started ? (
            `Continue · try ${init!.tries.length + 1}/${MAX_TRIES}`
          ) : (
            <>
              Play now <Icon name="play" filled className="h-3.5 w-3.5" />
            </>
          )}
        </button>
        {context.username && <p className="truncate text-[11px] text-muted [@media(max-height:260px)]:hidden">Playing as u/{context.username}</p>}
      </div>
    </div>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Splash />
  </StrictMode>
);
