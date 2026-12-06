/**
 * A one-off burst of paper confetti for a win. Pure CSS, ~60 pieces, gone after 2.6 s.
 * Not rendered at all when the player prefers reduced motion.
 */
import { useMemo, useState, type CSSProperties } from 'react';

/** A fixed scatter that looks random: same burst every time, and pure for React. */
const rnd = (i: number, k: number) => {
  const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

const COLORS = ['#ffc533', '#ff6b6b', '#7c5cff', '#19b5a5', '#43b649', '#5fb3d6', '#f07c1f'];

export const Confetti = ({ pieces = 60 }: { pieces?: number }) => {
  const [still] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const bits = useMemo(
    () =>
      Array.from({ length: pieces }, (_, i) => ({
        left: rnd(i, 1) * 100,
        delay: rnd(i, 2) * 0.35,
        duration: 1.6 + rnd(i, 3) * 1,
        drift: (rnd(i, 4) - 0.5) * 160,
        spin: (rnd(i, 5) - 0.5) * 1080,
        w: 6 + rnd(i, 6) * 6,
        round: i % 4 === 0,
        color: COLORS[i % COLORS.length]!,
      })),
    [pieces]
  );
  if (still) return null;
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      {bits.map((b, i) => (
        <span
          key={i}
          className="absolute -top-4 block animate-[confetti_var(--d)_cubic-bezier(0.2,0.6,0.4,1)_var(--delay)_both]"
          style={
            {
              left: `${b.left}%`,
              width: b.w,
              height: b.round ? b.w : b.w * 0.45,
              borderRadius: b.round ? '50%' : 2,
              background: b.color,
              '--d': `${b.duration}s`,
              '--delay': `${b.delay}s`,
              '--drift': `${b.drift}px`,
              '--spin': `${b.spin}deg`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
};
