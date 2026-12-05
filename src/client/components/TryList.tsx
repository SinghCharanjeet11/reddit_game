/**
 * The feedback rows: one per try, year on the left, place on the right.
 * Chips are coloured by heat; the newest row lands with a little flip.
 * Compact on purpose: five rows must fit on a 360×640 screen with everything else.
 */
import type { TryResult } from '../../shared/api';
import { COMPASS_ARROW } from '../../shared/geo';
import { HEAT_BG } from './heat';

const yearHint = (t: TryResult) =>
  t.year.direction === 'exact' ? '✓ exact' : t.year.direction === 'older' ? '◀ older' : 'later ▶';

const km = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10_000 ? 0 : 1)}k km` : `${n} km`);

const placeHint = (t: TryResult) => (t.place.found ? '✓ found' : `${km(t.place.distanceKm)} ${t.place.compass ? COMPASS_ARROW[t.place.compass] : ''}`);

export const TryList = ({ tries }: { tries: TryResult[] }) => (
  <ol className="flex w-full flex-col gap-1 text-[13px] leading-none [perspective:400px]" aria-label="Your tries">
    {tries.map((t, i) => (
      <li
        key={t.tryNumber}
        className={`grid grid-cols-[1.1rem_1fr_1fr] items-center gap-1.5 ${i === tries.length - 1 ? 'animate-land' : ''}`}
        style={{ transformOrigin: 'top' }}
      >
        <span className="text-center text-[11px] font-semibold text-muted tabular-nums">{t.tryNumber}</span>
        <span className={`flex h-7 items-center justify-between gap-1 rounded-md border px-2 ${HEAT_BG[t.year.heat]}`}>
          <b className="tabular-nums">{t.guess.year}</b>
          <span className="text-[12px]">{yearHint(t)}</span>
        </span>
        <span className={`flex h-7 items-center justify-between gap-1 rounded-md border px-2 ${HEAT_BG[t.place.heat]}`}>
          <b className="tabular-nums">{placeHint(t)}</b>
          {t.place.sameCountry && !t.place.found && <span className="text-[11px]" title="Right country">✓ country</span>}
        </span>
      </li>
    ))}
  </ol>
);
