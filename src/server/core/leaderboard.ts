/** Daily leaderboard backed by a sorted set. */
import { redis } from '@devvit/web/server';
import type { DayKey, LeaderboardEntry } from '../../shared/api';
import { keys } from './keys';

export const submitScore = async (day: DayKey, username: string, score: number) => {
  await redis.zAdd(keys.leaderboard(day), { member: username, score });
};

export const getTop = async (day: DayKey, limit = 10): Promise<LeaderboardEntry[]> => {
  const rows = await redis.zRange(keys.leaderboard(day), 0, limit - 1, { by: 'rank', reverse: true });
  return rows.map((row, i) => ({ rank: i + 1, username: row.member, score: row.score }));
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
  return { rank: total - rank, username, score };
};
