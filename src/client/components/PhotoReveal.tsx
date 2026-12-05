/**
 * PLACEHOLDER crop-reveal – the photo scaled around `focus`, zooming out a step per try.
 *
 * TODO(Member B): make this the "wow" moment:
 *  - smooth zoom-out between tries (transform only, ~600ms ease-out)
 *  - on the last step, a "developing photo" or shutter effect as the full picture appears
 *  - tap to view full-screen (with pinch-zoom) once the day is over
 *  - respect prefers-reduced-motion
 */
import type { PuzzlePrompt } from '../../shared/api';
import { REVEAL_ZOOM } from '../../shared/game';

type Props = {
  puzzle: PuzzlePrompt;
  /** Tries already used; the zoom steps down with each one. */
  triesUsed: number;
  /** Show the whole photo (day over). */
  full: boolean;
};

const zoomFor = (triesUsed: number, full: boolean) =>
  full ? 1 : (REVEAL_ZOOM[Math.min(triesUsed, REVEAL_ZOOM.length - 1)] ?? 1);

export const PhotoReveal = ({ puzzle, triesUsed, full }: Props) => {
  const zoom = zoomFor(triesUsed, full);
  return (
    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-neutral-200 dark:bg-neutral-800">
      <img
        src={puzzle.image}
        alt="Today's mystery photo"
        className="h-full w-full object-cover transition-transform duration-700 ease-out motion-reduce:transition-none"
        style={{
          transform: `scale(${zoom})`,
          transformOrigin: `${puzzle.focus.x * 100}% ${puzzle.focus.y * 100}%`,
        }}
        draggable={false}
      />
      {!full && (
        <span className="absolute bottom-2 right-2 rounded-full bg-black/60 px-2 py-0.5 text-xs text-white">
          {zoom.toFixed(1)}× zoom
        </span>
      )}
    </div>
  );
};
