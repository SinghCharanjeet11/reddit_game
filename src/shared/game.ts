/** Game-wide constants and tiny helpers used by both client and server. */

import type { DayKey } from './api';

export const GAME_NAME = 'Hue Knew?';

/** Words per daily puzzle. */
export const WORDS_PER_DAY = 5;

/** Day #1 of the game – used to show "Hue Knew? #N". */
export const LAUNCH_DAY: DayKey = '2026-12-04';

/** Below this many answers the crowd result is shown as "still forming". */
export const MIN_CROWD_FOR_CONFIDENCE = 5;

/** How many individual picks the server samples for the reveal animation. */
export const CROWD_SAMPLE_SIZE = 60;

export const toDayKey = (date: Date): DayKey => date.toISOString().slice(0, 10);

export const todayKey = (): DayKey => toDayKey(new Date());

export const addDays = (day: DayKey, delta: number): DayKey => {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + delta);
  return toDayKey(d);
};

export const puzzleNumber = (day: DayKey): number => {
  const ms = Date.parse(`${day}T00:00:00Z`) - Date.parse(`${LAUNCH_DAY}T00:00:00Z`);
  return Math.floor(ms / 86_400_000) + 1;
};
