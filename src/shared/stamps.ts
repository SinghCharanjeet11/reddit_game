/**
 * Passport stamps: small rewards for a finished day. Shared so the server awards exactly
 * what the client describes. A stamp is earned once and kept forever.
 */
import type { TryResult } from './api';

export type StampId =
  | 'first-print'
  | 'spot-on'
  | 'bullseye'
  | 'first-try'
  | 'globetrotter'
  | 'streak-3'
  | 'streak-7'
  | 'streak-30';

export type StampDef = {
  id: StampId;
  name: string;
  /** How to earn it, shown under a locked stamp. */
  how: string;
};

/** Pin within this many km of the real place for the Bullseye stamp. */
export const BULLSEYE_KM = 25;
/** Different countries found for the Globetrotter stamp. */
export const GLOBETROTTER_COUNTRIES = 5;
/** Streak lengths that earn a stamp, in order. */
export const STREAK_MILESTONES = [3, 7, 30] as const;

export const STAMPS: readonly StampDef[] = [
  { id: 'first-print', name: 'First print', how: 'Finish your first photo' },
  { id: 'spot-on', name: 'Spot-on year', how: 'Guess the exact year' },
  { id: 'bullseye', name: 'Bullseye', how: `Pin within ${BULLSEYE_KM} km` },
  { id: 'first-try', name: 'First try', how: 'Find both on your first try' },
  { id: 'globetrotter', name: 'Globetrotter', how: `Find places in ${GLOBETROTTER_COUNTRIES} countries` },
  { id: 'streak-3', name: '3-day streak', how: 'Play 3 days in a row' },
  { id: 'streak-7', name: 'One week', how: 'Play 7 days in a row' },
  { id: 'streak-30', name: 'One month', how: 'Play 30 days in a row' },
];

export const stampById = (id: StampId) => STAMPS.find((s) => s.id === id)!;

/**
 * Stamps a finished day qualifies for. `countriesFound` counts this day's country if found;
 * `streak` is the streak after this day.
 */
export const stampsForDay = (tries: TryResult[], countriesFound: number, streak: number): StampId[] => {
  const out: StampId[] = ['first-print'];
  if (tries.some((t) => t.year.direction === 'exact')) out.push('spot-on');
  if (tries.some((t) => t.place.distanceKm <= BULLSEYE_KM)) out.push('bullseye');
  const first = tries[0];
  if (tries.length === 1 && first && first.year.direction === 'exact' && first.place.found) out.push('first-try');
  if (countriesFound >= GLOBETROTTER_COUNTRIES) out.push('globetrotter');
  for (const n of STREAK_MILESTONES) if (streak >= n) out.push(`streak-${n}`);
  return out;
};
