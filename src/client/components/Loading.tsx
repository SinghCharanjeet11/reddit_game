/**
 * The loading screen, styled as a darkroom: a blank print first ("Connecting…"), then today's
 * crop developing on it ("Developing photo #N…") while the bar fills. The game opens once the
 * photo has arrived, so it never appears half drawn.
 */
import { useEffect, useState } from 'react';
import type { InitResponse } from '../../shared/api';
import { GAME_NAME, REVEAL_ZOOM } from '../../shared/game';

export const Loading = ({ init }: { init: InitResponse | null }) => {
  const [started, setStarted] = useState(false);
  const [photoIn, setPhotoIn] = useState(false);
  useEffect(() => {
    const raf = requestAnimationFrame(() => setStarted(true));
    return () => cancelAnimationFrame(raf);
  }, []);

  const progress = photoIn ? 100 : init ? 70 : started ? 35 : 0;
  const zoom = REVEAL_ZOOM[Math.min(init?.tries.length ?? 0, REVEAL_ZOOM.length - 1)];
  const label = !init ? 'Connecting…' : init.summary ? 'Opening your results…' : `Developing photo #${init.puzzleNumber}…`;

  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center">
      <p className="title text-xl">{GAME_NAME}</p>
      <div className="print aspect-[3/4] w-[min(11rem,42vw)] p-2">
        <div className="relative h-full w-full overflow-hidden rounded-lg bg-[#f7ecd6]">
          {init && (
            <img
              src={init.puzzle.image}
              alt=""
              onLoad={() => setPhotoIn(true)}
              className={`h-full w-full object-cover ${photoIn ? 'animate-develop' : 'opacity-0'}`}
              style={{ transform: `scale(${zoom})`, transformOrigin: `${init.puzzle.focus.x * 100}% ${init.puzzle.focus.y * 100}%` }}
            />
          )}
          {!photoIn && <span className="absolute inset-0 bg-pop/10 motion-safe:animate-pulse" aria-hidden />}
        </div>
      </div>
      <div className="flex w-[min(12rem,50vw)] flex-col items-center gap-1.5">
        <span className="block h-2 w-full overflow-hidden rounded-full border border-ink/20 bg-line" role="progressbar" aria-valuenow={progress} aria-valuemax={100} aria-label="Loading">
          <span className="block h-full rounded-full bg-accent transition-[width] duration-[1200ms] ease-out" style={{ width: `${progress}%` }} />
        </span>
        <p className="text-sm font-semibold text-muted" aria-live="polite">
          {label}
        </p>
      </div>
    </div>
  );
};
