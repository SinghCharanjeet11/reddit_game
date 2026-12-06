/**
 * The feedback rows: one per try, year on the left, place on the right.
 * Chips are coloured by heat; the newest row lands with a little flip.
 * Compact on purpose: five rows must fit on a 360×640 screen with everything else.
 */
import type { TryResult } from '../../shared/api';
import { HEAT_BG } from './heat';
import { CompassArrow, Icon } from './Icon';

const km = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10_000 ? 0 : 1)}k km` : `${n} km`);

/** "earlier" = the photo is older than this guess. */
export const YearHint = ({ t }: { t: TryResult }) =>
  t.year.direction === 'exact' ? (
    <span className="inline-flex items-center gap-0.5 font-semibold">
      <Icon name="check" className="h-3.5 w-3.5" /> exact
    </span>
  ) : t.year.direction === 'older' ? (
    <span className="inline-flex items-center gap-0.5">
      <Icon name="arrowLeft" className="h-3.5 w-3.5" /> earlier
    </span>
  ) : (
    <span className="inline-flex items-center gap-0.5">
      later <Icon name="arrowRight" className="h-3.5 w-3.5" />
    </span>
  );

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
          <span className="text-[12px]">
            <YearHint t={t} />
          </span>
        </span>
        <span className={`flex h-7 items-center justify-between gap-1 rounded-md border px-2 ${HEAT_BG[t.place.heat]}`}>
          {t.place.found ? (
            <b className="inline-flex items-center gap-0.5">
              <Icon name="check" className="h-3.5 w-3.5" /> found
            </b>
          ) : (
            <b className="inline-flex items-center gap-1 whitespace-nowrap tabular-nums">
              {km(t.place.distanceKm)}
              {t.place.compass && <CompassArrow dir={t.place.compass} />}
            </b>
          )}
          {t.place.sameCountry && !t.place.found && (
            <span className="inline-flex items-center gap-0.5 text-[11px] whitespace-nowrap">
              <Icon name="check" className="h-3 w-3" /> country
            </span>
          )}
        </span>
      </li>
    ))}
  </ol>
);
