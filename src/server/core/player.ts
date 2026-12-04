/** Per-player state: today's answers, streaks and lifetime stats. */
import { redis } from '@devvit/web/server';
import type { DayKey, PlayerResult, PlayerStats } from '../../shared/api';
import { sanitize } from '../../shared/color';
import { addDays } from '../../shared/game';
import { keys } from './keys';

export const getPlayerResults = async (day: DayKey, userId: string): Promise<PlayerResult[]> => {
  const raw = await redis.hGetAll(keys.playerDay(day, userId));
  return Object.values(raw)
    .map(parseResult)
    .filter((r): r is PlayerResult => r !== null)
    .sort((x, y) => x.index - y.index);
};

export const savePlayerResult = async (day: DayKey, userId: string, result: PlayerResult) => {
  await redis.hSet(keys.playerDay(day, userId), { [String(result.index)]: JSON.stringify(result) });
};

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
 * Call once when a player finishes a day.
 * Streak continues if their previous finished day was yesterday.
 * TODO(Member A): mirror streak into user flair (see flair.ts).
 */
export const completeDay = async (day: DayKey, userId: string, dailyScore: number): Promise<PlayerStats> => {
  const key = keys.playerStats(userId);
  const raw = await redis.hGetAll(key);
  if (raw.lastDay === day) return getPlayerStats(userId); // already counted

  const streak = raw.lastDay === addDays(day, -1) ? Number(raw.streak ?? 0) + 1 : 1;
  const bestStreak = Math.max(streak, Number(raw.bestStreak ?? 0));

  await redis.hSet(key, {
    lastDay: day,
    streak: String(streak),
    bestStreak: String(bestStreak),
    gamesPlayed: String(Number(raw.gamesPlayed ?? 0) + 1),
    totalScore: String(Number(raw.totalScore ?? 0) + dailyScore),
  });
  return getPlayerStats(userId);
};

const parseResult = (raw: string): PlayerResult | null => {
  try {
    const v: unknown = JSON.parse(raw);
    if (typeof v !== 'object' || v === null) return null;
    const { index, score, color } = v as Record<string, unknown>;
    const c = sanitize(color);
    if (typeof index !== 'number' || typeof score !== 'number' || !c) return null;
    return { index, score, color: c };
  } catch {
    return null;
  }
};
