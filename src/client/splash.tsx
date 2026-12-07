/**
 * Inline view shown in the Reddit feed. MUST stay tiny and fast (no heavy deps: no map, no game screens).
 * The shell renders at once; the teaser crop, players today and streak fill in from /api/init.
 * Once you've played, it becomes your result: score, grid, the answer's year and a countdown.
 */
import './styles/index.css';

import { context, requestExpandedMode } from '@devvit/web/client';
import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { InitResponse } from '../shared/api';
import { GAME_NAME, MAX_TRIES, REVEAL_ZOOM } from '../shared/game';
import { api } from './api/client';
import { Icon } from './components/Icon';
import { useNextPhotoIn } from './components/countdown';
import { HEAT_DOT } from './components/heat';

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
    <div className="relative mx-auto flex h-full max-w-xl items-center gap-3 overflow-hidden p-3 min-[380px]:gap-4 min-[380px]:p-4">
      {init && init.stats.streak > 0 && <StreakBadge streak={init.stats.streak} />}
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
          {done && (
            <span className="title absolute bottom-1.5 left-1.5 rotate-[-4deg] rounded-lg border-2 border-ink bg-accent px-1.5 text-lg leading-tight text-ink shadow-[0_2px_0_var(--color-ink)]">
              {init!.summary!.answer.year}
            </span>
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
        {done ? (
          <DoneSummary init={init!} />
        ) : (
          <>
            <p className="text-[13px] leading-snug text-muted min-[380px]:text-sm">
              {init ? `Photo #${init.puzzleNumber} · ${dayLabel(init.dayKey)}. ` : 'A daily photo. '}Guess the year and drop a pin. {MAX_TRIES} tries.
            </p>
            {init && init.playersToday > 0 && (
              <p className="inline-flex items-center gap-1 text-xs text-muted">
                <Icon name="users" className="h-3.5 w-3.5" /> {init.playersToday.toLocaleString()} played today
              </p>
            )}
          </>
        )}

        <button className="btn-primary mt-1 self-start px-5 py-2.5 whitespace-nowrap" onClick={(e) => requestExpandedMode(e.nativeEvent, 'game')}>
          {done ? (
            'See results'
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

/** Flame and streak count in the card's corner. */
const StreakBadge = ({ streak }: { streak: number }) => (
  <span
    className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-full border-2 border-ink bg-card px-2 py-0.5 text-sm font-black tabular-nums shadow-[0_2px_0_var(--color-ink)]"
    aria-label={`${streak} day streak`}
  >
    <Icon name="flame" filled className="h-4 w-4 text-pop" /> {streak}
  </span>
);

/** After playing: how it went, the spoiler-free grid, and when the next photo comes. */
const DoneSummary = ({ init }: { init: InitResponse }) => {
  const { summary, tries } = init;
  const nextIn = useNextPhotoIn();
  if (!summary) return null;
  return (
    <>
      <p className="text-sm leading-snug">
        <b>{summary.solved ? `Solved in ${tries.length}/${MAX_TRIES}` : 'Not this time'}</b>
        <span className="text-muted"> · </span>
        <b className="tabular-nums">{summary.score.total}</b> <span className="text-muted">pts</span>
      </p>
      <div className="flex flex-col gap-0.5" role="img" aria-label="Your tries, coloured by how close they were">
        {(['year', 'place'] as const).map((row) => (
          <span key={row} className="flex items-center gap-0.5">
            <Icon name={row === 'year' ? 'calendar' : 'pin'} className="mr-0.5 h-3.5 w-3.5 text-muted" />
            {tries.map((t) => (
              <span key={t.tryNumber} className={`h-3.5 w-3.5 rounded-[3px] ${HEAT_DOT[t[row].heat]}`} />
            ))}
          </span>
        ))}
      </div>
      <p className="text-xs text-muted">
        Next photo in <b className="text-ink tabular-nums">{nextIn}</b>
      </p>
    </>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Splash />
  </StrictMode>
);
