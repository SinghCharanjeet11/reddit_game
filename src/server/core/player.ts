/** Per-player state: today's tries, streaks and lifetime stats. */
import { redis } from '@devvit/web/server';
import type { DayKey, PlayerStats, TryResult } from '../../shared/api';
import { addDays } from '../../shared/game';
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

export const EMPTY_STATS: PlayerStats = { streak: 0, bestStreak: 0, gamesPlayed: 0, averageScore: 0 };

export const getPlayerStats = async (userId: string): Promise<PlayerStats> => {
  const raw = await redis.hGetAll(keys.playerStats(userId));
  const gamesPlayed = Number(raw.gamesPlayed ?? 0);
  return {
    streak: Number(raw.streak ?? 0),
    bestStreak: Number(raw.bestStreak ?? 0),
    gamesPlayed,
    averageScore: gamesPlayed ? Math.round(Number(raw.totalScore ?? 0) / gamesPlayed) : 0,
  };
};

/**
 * Call once when a player's day ends.
 * Streak continues if their previous finished day was yesterday.
 * Returns `firstTime: false` if this day was already counted (safe to call twice).
 */
export const completeDay = async (
  day: DayKey,
  userId: string,
  dailyScore: number
): Promise<{ stats: PlayerStats; firstTime: boolean }> => {
  const key = keys.playerStats(userId);
  const raw = await redis.hGetAll(key);
  if (raw.lastDay === day) return { stats: await getPlayerStats(userId), firstTime: false };

  // TODO(Member A): replaying an OLD post must not reset a streak – only count `day === todayKey()` for streaks.
  const streak = raw.lastDay === addDays(day, -1) ? Number(raw.streak ?? 0) + 1 : 1;
  const bestStreak = Math.max(streak, Number(raw.bestStreak ?? 0));

  await redis.hSet(key, {
    lastDay: day,
    streak: String(streak),
    bestStreak: String(bestStreak),
    gamesPlayed: String(Number(raw.gamesPlayed ?? 0) + 1),
    totalScore: String(Number(raw.totalScore ?? 0) + dailyScore),
  });
  return { stats: await getPlayerStats(userId), firstTime: true };
};
