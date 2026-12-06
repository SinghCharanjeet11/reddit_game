/**
 * Daily leaderboard backed by a sorted set.
 *
 * Ties are fair: the stored value packs three things, most important first,
 *   points (0–240) · tries to spare (0–4) · how early in the day you finished
 * so equal points go to fewer tries, then to whoever finished first.
 * Players only ever see the points.
 */
import { redis } from '@devvit/web/server';
import type { DayKey, LeaderboardEntry } from '../../shared/api';
import { MAX_TRIES } from '../../shared/game';
import { keys } from './keys';

const POINTS = 10_000_000; // one point outweighs every tie-breaker
const SPARE = 100_000; // one spare try outweighs any finishing time
const LATEST = 99_999; // seconds after midnight UTC (a day has 86 400)

/** The sortable value for a finish. Pure, so it can be tested. */
export const packScore = (points: number, triesUsed: number, finishedAt: number, day: DayKey) => {
  const seconds = Math.floor((finishedAt - Date.parse(`${day}T00:00:00Z`)) / 1000);
  const early = LATEST - Math.min(LATEST, Math.max(0, seconds)); // playing an old post later ranks last among ties
  const spare = Math.max(0, MAX_TRIES - triesUsed);
  return points * POINTS + spare * SPARE + early;
};

/** Points from a stored value (older entries stored the plain points). */
export const unpackPoints = (value: number) => (value >= POINTS ? Math.floor(value / POINTS) : value);

export const submitScore = async (day: DayKey, username: string, points: number, triesUsed: number) => {
  await redis.zAdd(keys.leaderboard(day), { member: username, score: packScore(points, triesUsed, Date.now(), day) });
};

export const getTop = async (day: DayKey, limit = 10): Promise<LeaderboardEntry[]> => {
  const rows = await redis.zRange(keys.leaderboard(day), 0, limit - 1, { by: 'rank', reverse: true });
  return rows.map((row, i) => ({ rank: i + 1, username: row.member, score: unpackPoints(row.score) }));
};

export const getRank = async (day: DayKey, username: string): Promise<LeaderboardEntry | null> => {
  const key = keys.leaderboard(day);
  const [score, rank, total] = await Promise.all([
    redis.zScore(key, username),
    redis.zRank(key, username),
    redis.zCard(key),
  ]);
  if (score === undefined || rank === undefined) return null;
  // zRank is ascending; convert to "1 = best"
  return { rank: total - rank, username, score: unpackPoints(score) };
};
