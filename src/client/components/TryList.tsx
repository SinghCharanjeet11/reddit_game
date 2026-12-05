/**
 * The feedback rows: one per try, year on the left, place on the right.
 *
 * TODO(Member B): make each new row land with a little flip/slide, colour the
 * chips by heat, and keep it readable at 360px wide.
 */
import type { TryResult } from '../../shared/api';
import { COMPASS_ARROW, HEAT_EMOJI } from '../../shared/geo';

const yearHint = (t: TryResult) =>
  t.year.direction === 'exact' ? 'exact!' : t.year.direction === 'older' ? 'older ↑' : 'younger ↓';

const placeHint = (t: TryResult) =>
  t.place.found
    ? 'found it!'
    : `${t.place.distanceKm.toLocaleString()} km ${t.place.compass ? COMPASS_ARROW[t.place.compass] : ''}${t.place.sameCountry ? ' · right country ✓' : ''}`;

export const TryList = ({ tries }: { tries: TryResult[] }) => (
  <ol className="flex w-full flex-col gap-1 text-sm">
    {tries.map((t) => (
      <li key={t.tryNumber} className="grid grid-cols-[auto_1fr_1fr] items-center gap-2 rounded-xl bg-black/5 px-3 py-1.5 dark:bg-white/10">
        <span className="text-neutral-500 tabular-nums">{t.tryNumber}</span>
        <span>
          {HEAT_EMOJI[t.year.heat]} {t.guess.year} · {yearHint(t)}
        </span>
        <span>
          {HEAT_EMOJI[t.place.heat]} {placeHint(t)}
        </span>
      </li>
    ))}
  </ol>
);
