/** Per-player state: today's tries, streaks and lifetime stats. */
import { redis } from '@devvit/web/server';
import type { DayKey, PlayerStats, TryResult } from '../../shared/api';
import { addDays, todayKey } from '../../shared/game';
import { STAMPS, stampsForDay } from '../../shared/stamps';
import { keys } from './keys';

export const getPlayerTries = async (day: DayKey, userId: string): Promise<TryResult[]> => {
  const raw = await redis.get(keys.playerTries(day, userId));
  if (!raw) return [];
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value) ? (value as TryResult[]) : [];
  } catch {
    return [];
  }
};

export const savePlayerTries = async (day: DayKey, userId: string, tries: TryResult[]) => {
  await redis.set(keys.playerTries(day, userId), JSON.stringify(tries));
};

export const EMPTY_STATS: PlayerStats = {
  streak: 0,
  bestStreak: 0,
  gamesPlayed: 0,
  averageScore: 0,
  week: [false, false, false, false, false, false, false],
  stamps: [],
  countries: 0,
};

export const getPlayerStats = async (userId: string, today: DayKey = todayKey()): Promise<PlayerStats> => {
  const [raw, days, stamps, countries] = await Promise.all([
    redis.hGetAll(keys.playerStats(userId)),
    redis.hGetAll(keys.playerDays(userId)),
    redis.hGetAll(keys.playerStamps(userId)),
    redis.hGetAll(keys.playerCountries(userId)),
  ]);
  const gamesPlayed = Number(raw.gamesPlayed ?? 0);
  // A streak is only alive if the last daily photo you finished was today's or yesterday's.
  const alive = raw.lastDay === today || raw.lastDay === addDays(today, -1);
  return {
    streak: alive ? Number(raw.streak ?? 0) : 0,
    bestStreak: Number(raw.bestStreak ?? 0),
    gamesPlayed,
    averageScore: gamesPlayed ? Math.round(Number(raw.totalScore ?? 0) / gamesPlayed) : 0,
    week: [-6, -5, -4, -3, -2, -1, 0].map((d) => addDays(today, d) in days),
    stamps: STAMPS.filter((s) => s.id in stamps).map((s) => ({ id: s.id, day: stamps[s.id]! })),
    countries: Object.keys(countries).length,
  };
};

/**
 * Gives the stamps a finished day earns. Call only the first time a day is finished.
 * Stamps already held keep the day they were first earned.
 */
export const awardStamps = async (
  day: DayKey,
  userId: string,
  tries: TryResult[],
  country: string,
  streak: number
) => {
  const countriesKey = keys.playerCountries(userId);
  if (tries.some((t) => t.place.found)) await redis.hSetNX(countriesKey, country, day);
  const countries = Object.keys(await redis.hGetAll(countriesKey)).length;
  const earned = stampsForDay(tries, countries, streak);
  for (const id of earned) await redis.hSetNX(keys.playerStamps(userId), id, day);
};

/**
 * Call once when a player's day ends. Safe to call twice: the second call changes nothing.
 *
 * Every finished day counts towards games played and the average score, but only
 * TODAY's photo moves the streak. Replaying an old post never resets or extends it.
 */
export const completeDay = async (
  day: DayKey,
  userId: string,
  dailyScore: number,
  today: DayKey = todayKey()
): Promise<{ stats: PlayerStats; firstTime: boolean }> => {
  const firstTime = (await redis.hSetNX(keys.playerDays(userId), day, String(dailyScore))) === 1;
  if (!firstTime) return { stats: await getPlayerStats(userId, today), firstTime };

  const key = keys.playerStats(userId);
  const raw = await redis.hGetAll(key);
  const update: Record<string, string> = {
    gamesPlayed: String(Number(raw.gamesPlayed ?? 0) + 1),
    totalScore: String(Number(raw.totalScore ?? 0) + dailyScore),
  };

  if (day === today) {
    const streak = raw.lastDay === addDays(day, -1) ? Number(raw.streak ?? 0) + 1 : 1;
    update.lastDay = day;
    update.streak = String(streak);
    update.bestStreak = String(Math.max(streak, Number(raw.bestStreak ?? 0)));
  }

  await redis.hSet(key, update);
  return { stats: await getPlayerStats(userId, today), firstTime };
};

/**
 * Lets one guess through at a time per player and day (stops a double tap adding two tries).
 * Returns false if another guess is already being processed.
 */
export const tryLock = async (day: DayKey, userId: string): Promise<boolean> => {
  const key = keys.playerLock(day, userId);
  const n = await redis.incrBy(key, 1);
  await redis.expire(key, 10); // always (re)set, so a crashed request can never lock a player out
  return n === 1;
};

export const unlock = async (day: DayKey, userId: string) => {
  await redis.del(keys.playerLock(day, userId));
};
