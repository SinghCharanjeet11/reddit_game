/** Game-wide constants and tiny helpers used by both client and server. */

import type { DayKey } from './api';

export const GAME_NAME = 'When & Where';

/** Guesses per daily photo. Each try = one year + one map pin. */
export const MAX_TRIES = 5;

/** Earliest and latest year a player can pick. */
export const YEAR_MIN = 1850;
export const YEAR_MAX = new Date().getUTCFullYear();

/**
 * A pin this close (km) to the real spot counts as "found". Generous on purpose:
 * a finger on a phone-sized world map can't do better than a region.
 */
export const FOUND_KM = 150;

/**
 * Photo zoom per try (the crop-reveal twist): try 1 sees a tight crop,
 * every wrong try zooms out, the full photo is shown when the day is over.
 * Index = tries already used. The photo is scaled around `puzzle.focus`.
 */
export const REVEAL_ZOOM = [3.2, 2.4, 1.8, 1.35, 1.1] as const;

/** Extra points for each try you did not need (only when both year and place are found). */
export const BONUS_PER_SPARE_TRY = 10;

/** Highest possible daily total: 100 (year) + 100 (place) + bonus for 4 spare tries. */
export const MAX_DAILY_SCORE = 200 + BONUS_PER_SPARE_TRY * (MAX_TRIES - 1);

/** Day #1 of the game – used to show "When & Where #N". */
export const LAUNCH_DAY: DayKey = '2026-12-04';

/** Below this many players the crowd map is shown as "still forming". */
export const MIN_CROWD_FOR_CONFIDENCE = 5;

/** How many crowd pins the server samples for the end-of-day heat map. */
export const CROWD_SAMPLE_SIZE = 150;

/** Year histogram bucket size (years). */
export const YEAR_BUCKET = 10;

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
