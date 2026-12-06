/**
 * Small illustrations for the first-time cards, drawn from the real game's parts
 * (a print that zooms out, the year wheels, the cartoon map, the real clue rows).
 * Spoiler-free: the photo is an invented scene, not today's.
 */
import type { TryResult } from '../../shared/api';
import { TryList } from './TryList';

/** An old photo of an invented harbour, starting on a detail and zooming out step by step. */
export const IntroPhoto = () => (
  <div className="print w-60 rotate-[-2deg]">
    <div className="relative aspect-[10/7] overflow-hidden rounded-[3px]">
      <svg
        viewBox="0 0 200 140"
        className="h-full w-full motion-safe:animate-[reveal_6s_cubic-bezier(0.22,1,0.36,1)_infinite]"
        style={{ transformOrigin: '31% 26%' }}
        aria-hidden
      >
        <defs>
          <linearGradient id="intro-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#efe4ca" />
            <stop offset="1" stopColor="#d6c29b" />
          </linearGradient>
        </defs>
        <rect width="200" height="140" fill="url(#intro-sky)" />
        <circle cx="152" cy="34" r="13" fill="#f7eed8" />
        <path d="M118 30l5 3 5-3M134 22l4 2.5 4-2.5" fill="none" stroke="#5b4a35" strokeWidth="1.4" strokeLinecap="round" />
        <path d="M0 92 Q40 70 82 86 T200 80 V140 H0Z" fill="#b8a27a" />
        <path d="M0 106 H200 V140 H0Z" fill="#8c7653" />
        <path d="M10 114h30M70 122h40M140 116h36" stroke="#a38d68" strokeWidth="2" strokeLinecap="round" />
        {/* the lighthouse: the detail the photo opens on */}
        <path d="M54 92 L58 40 H70 L74 92Z" fill="#f2e8d2" stroke="#3b3024" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M56.6 60 H71.4 M55.4 76 H72.6" stroke="#9b4b3a" strokeWidth="5" />
        <rect x="57" y="30" width="14" height="10" rx="1.5" fill="#f7d77a" stroke="#3b3024" strokeWidth="1.6" />
        <path d="M55 30 L64 22 L73 30Z" fill="#9b4b3a" stroke="#3b3024" strokeWidth="1.6" strokeLinejoin="round" />
        {/* a boat */}
        <path d="M120 104 H160 L154 112 H126Z" fill="#5b4a35" />
        <path d="M140 104 V80 L156 100Z" fill="#f2e8d2" stroke="#3b3024" strokeWidth="1.2" strokeLinejoin="round" />
      </svg>
    </div>
  </div>
);

const LAND_D = 'M26 34 Q40 22 62 28 T98 40 Q108 56 94 70 T60 86 Q40 92 32 76 T26 34Z';

const WHEELS = [
  ['18', '19', '20'],
  ['9', '0', '1'],
  ['2', '3', '4'],
];

/** The year wheels next to a corner of the cartoon map with a pin landing. */
export const IntroGuess = () => (
  <div className="flex items-center gap-4" aria-hidden>
    <div className="relative flex gap-2 px-2.5">
      <div className="absolute inset-x-0 top-1/2 h-9 -translate-y-1/2 rounded-lg bg-raised ring-1 ring-white/6" />
      {WHEELS.map((col, c) => (
        <div key={c} className={`relative flex flex-col items-center ${c === 0 ? 'w-10' : 'w-5'}`}>
          {col.map((d, r) => (
            <span
              key={r}
              className={`grid h-9 place-items-center text-[26px] leading-none font-semibold tabular-nums ${r === 1 ? 'text-ink' : 'scale-90 text-muted/50'}`}
            >
              {d}
            </span>
          ))}
        </div>
      ))}
    </div>
    <div className="relative h-28 w-32 overflow-hidden rounded-xl border-2 border-map-ink bg-ocean">
      <svg viewBox="0 0 128 112" className="absolute inset-0 h-full w-full">
        <path d="M8 20q3-3 6 0t6 0M86 92q3-3 6 0t6 0M96 16q3-3 6 0t6 0" fill="none" stroke="var(--color-wave)" strokeWidth="1.4" strokeLinecap="round" />
        <defs>
          <clipPath id="intro-land">
            <path d={LAND_D} />
          </clipPath>
        </defs>
        <path d={LAND_D} fill="none" stroke="var(--color-shore)" strokeWidth="7" strokeLinejoin="round" />
        <path d={LAND_D} fill="var(--color-map-shadow)" transform="translate(1.5 2)" />
        <g clipPath="url(#intro-land)">
          <rect width="128" height="112" fill="#bfe3a5" />
          <path d="M60 0 Q66 50 58 112 H128 V0Z" fill="#f7c59f" />
          <path d="M0 64 Q30 58 60 60 V112 H0Z" fill="#f6e7b4" />
          <path d="M60 0 Q66 50 58 112 M0 64 Q30 58 60 60" fill="none" stroke="var(--color-map-ink)" strokeWidth="1.4" />
        </g>
        <path d={LAND_D} fill="none" stroke="var(--color-map-ink)" strokeWidth="2" strokeLinejoin="round" />
      </svg>
      <svg
        viewBox="-10 -28 20 30"
        className="absolute top-[22%] left-[52%] h-9 w-6 motion-safe:animate-[drop_2.4s_cubic-bezier(0.22,1,0.36,1)_infinite]"
      >
        <path d="M0 0 C-2 -7 -9 -10 -9 -17 A9 9 0 1 1 9 -17 C9 -10 2 -7 0 0 Z" fill="var(--color-map-pin)" stroke="var(--color-map-ink)" strokeWidth="1.6" strokeLinejoin="round" />
        <circle cy="-17" r="3.4" fill="#fff" stroke="var(--color-map-ink)" strokeWidth="1.2" />
      </svg>
    </div>
  </div>
);

const at = { lat: 0, lng: 0 };
const SAMPLE: TryResult[] = [
  {
    tryNumber: 1,
    guess: { year: 1950, location: at, country: null },
    year: { direction: 'older', diff: 47, heat: 'cold' },
    place: { distanceKm: 2400, compass: 'NE', heat: 'cool', sameCountry: false, found: false },
  },
  {
    tryNumber: 2,
    guess: { year: 1908, location: at, country: null },
    year: { direction: 'older', diff: 5, heat: 'warm' },
    place: { distanceKm: 310, compass: 'E', heat: 'hot', sameCountry: true, found: false },
  },
  {
    tryNumber: 3,
    guess: { year: 1903, location: at, country: null },
    year: { direction: 'exact', diff: 0, heat: 'exact' },
    place: { distanceKm: 4, compass: null, heat: 'exact', sameCountry: true, found: true },
  },
];

/** The real clue rows, three tries to a win. */
export const IntroClues = () => (
  <div className="w-80 max-w-full text-left" aria-hidden>
    <TryList tries={SAMPLE} />
  </div>
);
