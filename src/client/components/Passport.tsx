/**
 * Streaks and passport stamps: the week strip, milestones, and the stamp collection.
 * Stamps look like rubber stamps in a travel passport (the game is about times and places).
 */
import type { PlayerStats } from '../../shared/api';
import { addDays } from '../../shared/game';
import { GLOBETROTTER_COUNTRIES, STAMPS, STREAK_MILESTONES, stampById, type StampId } from '../../shared/stamps';
import { Icon, type IconName } from './Icon';

const LOOK: Record<StampId, { icon: IconName; fill: string }> = {
  'first-print': { icon: 'camera', fill: 'bg-accent' },
  'spot-on': { icon: 'calendar', fill: 'bg-[#c9bcff]' },
  bullseye: { icon: 'pin', fill: 'bg-[#ffb3a8]' },
  'first-try': { icon: 'bolt', fill: 'bg-[#a8e3ab]' },
  globetrotter: { icon: 'globe', fill: 'bg-[#a9dcf0]' },
  'streak-3': { icon: 'flame', fill: 'bg-[#ffc89a]' },
  'streak-7': { icon: 'flame', fill: 'bg-[#ffa86b]' },
  'streak-30': { icon: 'flame', fill: 'bg-[#ff8a5c]' },
};

/** A slight, fixed tilt per stamp so the page looks stamped by hand. */
const TILT = [-6, 4, -3, 7, -5, 3, -7, 5];

type BadgeProps = { id: StampId; earned: boolean; size?: 'sm' | 'lg'; delayMs?: number };

export const StampBadge = ({ id, earned, size = 'sm', delayMs }: BadgeProps) => {
  const look = LOOK[id];
  const i = STAMPS.findIndex((s) => s.id === id);
  const dim = size === 'lg' ? 'h-20 w-20' : 'h-14 w-14';
  const iconSize = size === 'lg' ? 'h-8 w-8' : 'h-6 w-6';
  return (
    <span
      className={`relative grid shrink-0 place-items-center rounded-full ${dim} ${
        earned ? `border-2 border-ink ${look.fill} shadow-[0_2px_0_var(--color-ink)]` : 'border-2 border-dashed border-line bg-paper'
      } ${delayMs !== undefined ? 'animate-[stamp_0.5s_cubic-bezier(0.22,1,0.36,1)_both]' : ''}`}
      style={{ rotate: `${earned ? (TILT[i] ?? 0) : 0}deg`, animationDelay: delayMs !== undefined ? `${delayMs}ms` : undefined }}
    >
      {earned && <span className="absolute inset-1 rounded-full border-[1.5px] border-dashed border-ink/40" />}
      <Icon name={earned ? look.icon : 'lock'} className={`${earned ? iconSize : 'h-4 w-4'} ${earned ? 'text-ink' : 'text-muted/60'}`} />
    </span>
  );
};

/** "Mon" … for a UTC day key. */
const weekday = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString(undefined, { weekday: 'short', timeZone: 'UTC' });

const WeekStrip = ({ week, today }: { week: boolean[]; today: string }) => (
  <ol className="relative grid grid-cols-7 gap-1" aria-label="The last 7 days">
    <span className="absolute top-4 right-[7%] left-[7%] h-0.5 bg-line" aria-hidden />
    {week.map((played, i) => {
      const day = addDays(today, i - 6);
      const isToday = i === 6;
      return (
        <li key={day} className="relative flex flex-col items-center gap-1">
          <span
            className={`grid h-8 w-8 place-items-center rounded-full ${
              played ? 'border-2 border-ink bg-accent' : isToday ? 'border-2 border-dashed border-ink bg-paper' : 'border-2 border-dashed border-line bg-paper'
            }`}
          >
            {played && <Icon name="flame" filled className="h-4 w-4 text-pop" />}
          </span>
          <span className={`text-[11px] ${isToday ? 'font-bold text-ink' : 'text-muted'}`}>{isToday ? 'Today' : weekday(day)}</span>
          <span className="sr-only">{played ? 'played' : 'not played'}</span>
        </li>
      );
    })}
  </ol>
);

const Progress = ({ value, max }: { value: number; max: number }) => (
  <span className="block h-2 overflow-hidden rounded-full bg-line" role="progressbar" aria-valuenow={value} aria-valuemax={max}>
    <span className="block h-full rounded-full bg-pop transition-[width] duration-700" style={{ width: `${Math.min(100, (100 * value) / max)}%` }} />
  </span>
);

type SheetProps = { stats: PlayerStats; today: string; onClose: () => void };

export const StreakSheet = ({ stats, today, onClose }: SheetProps) => {
  const held = new Set(stats.stamps.map((s) => s.id));
  const next = STREAK_MILESTONES.find((n) => n > stats.streak);
  return (
    <div className="fixed inset-0 z-40 flex items-end bg-black/40" onClick={onClose}>
      <div
        role="dialog"
        aria-label="Your streak and stamps"
        className="mx-auto flex max-h-[88%] w-full max-w-xl animate-fade-up flex-col gap-4 overflow-y-auto rounded-t-2xl bg-paper p-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="title inline-flex items-center gap-2 text-xl">
            <Icon name="flame" filled className="h-5 w-5 text-pop" />
            {stats.streak === 1 ? '1 day streak' : `${stats.streak} day streak`}
          </h2>
          <button type="button" className="btn-ghost" onClick={onClose} aria-label="Close">
            <Icon name="close" className="h-5 w-5" />
          </button>
        </div>

        <section className="print flex flex-col gap-3 p-3">
          <WeekStrip week={stats.week} today={today} />
          <div className="grid grid-cols-2 divide-x divide-line rounded-md border border-line text-center">
            <p className="flex flex-col py-1.5">
              <span className="text-[11px] text-muted">Longest streak</span>
              <b className="tabular-nums">{stats.bestStreak} {stats.bestStreak === 1 ? 'day' : 'days'}</b>
            </p>
            <p className="flex flex-col py-1.5">
              <span className="text-[11px] text-muted">Photos played</span>
              <b className="tabular-nums">{stats.gamesPlayed}</b>
            </p>
          </div>
          {next ? (
            <div className="flex flex-col gap-1">
              <p className="flex justify-between text-sm">
                <span>
                  Next stamp: <b>{stampById(`streak-${next}`).name}</b>
                </span>
                <span className="text-muted tabular-nums">
                  {stats.streak}/{next}
                </span>
              </p>
              <Progress value={stats.streak} max={next} />
            </div>
          ) : (
            <p className="text-sm font-semibold">Every streak stamp earned. Keep it going!</p>
          )}
          <p className="text-xs text-muted">A new photo arrives every day at midnight UTC. Play it before the next one to keep your streak.</p>
        </section>

        <section className="flex flex-col gap-2">
          <h3 className="title flex items-baseline justify-between text-lg">
            Passport
            <span className="font-sans text-xs font-normal text-muted">
              {held.size} of {STAMPS.length} stamps
            </span>
          </h3>
          <ul className="grid grid-cols-4 gap-x-2 gap-y-3">
            {STAMPS.map((s) => {
              const earned = held.has(s.id);
              return (
                <li key={s.id} className="flex flex-col items-center gap-1 text-center">
                  <StampBadge id={s.id} earned={earned} />
                  <span className={`text-[11px] leading-tight font-semibold ${earned ? '' : 'text-muted'}`}>{s.name}</span>
                  {!earned && (
                    <span className="text-[10px] leading-tight text-muted">
                      {s.id === 'globetrotter' ? `${stats.countries}/${GLOBETROTTER_COUNTRIES} countries` : s.how}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </div>
  );
};

/** On the results screen: the stamps this photo just earned. */
export const NewStamps = ({ ids, onOpen }: { ids: StampId[]; onOpen: () => void }) => (
  <section className="print flex flex-col items-center gap-3 p-4 text-center">
    <h2 className="title text-lg">{ids.length === 1 ? 'New stamp!' : `${ids.length} new stamps!`}</h2>
    <ul className="flex flex-wrap justify-center gap-4">
      {ids.map((id, i) => (
        <li key={id} className="flex w-20 flex-col items-center gap-1.5">
          <StampBadge id={id} earned size="lg" delayMs={500 + i * 220} />
          <span className="text-xs leading-tight font-semibold">{stampById(id).name}</span>
        </li>
      ))}
    </ul>
    <button type="button" className="btn-ghost text-sm underline underline-offset-2" onClick={onOpen}>
      Open your passport
    </button>
  </section>
);
