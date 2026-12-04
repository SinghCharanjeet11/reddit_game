/**
 * Every Redis key the app uses, in one place.
 * Naming: <thing>:<scope...>. Keep it boring and greppable.
 */
import type { DayKey } from '../../shared/api';

export const keys = {
  /** postId → dayKey (which puzzle a post shows) */
  postDay: (postId: string) => `post:day:${postId}`,
  /** dayKey → postId (the official daily post) */
  dayPost: (day: DayKey) => `day:post:${day}`,
  /** dayKey → pinned "scores" comment id */
  dayPinnedComment: (day: DayKey) => `day:pinned:${day}`,
  /** JSON string[] – words chosen for a day (frozen once the day starts) */
  dayWords: (day: DayKey) => `day:words:${day}`,

  /** hash: L, a, b, n  (scaled ints) – running OKLab sum of all picks for one word */
  crowdSum: (day: DayKey, index: number) => `crowd:sum:${day}:${index}`,
  /** hash: bucket → count */
  crowdHue: (day: DayKey, index: number) => `crowd:hue:${day}:${index}`,
  /** zset with random scores → cheap random sample of picks */
  crowdSample: (day: DayKey, index: number) => `crowd:sample:${day}:${index}`,

  /** hash: index → JSON PlayerResult */
  playerDay: (day: DayKey, userId: string) => `player:day:${day}:${userId}`,
  /** hash: streak, bestStreak, gamesPlayed, totalScore, lastDay */
  playerStats: (userId: string) => `player:stats:${userId}`,

  /** zset: username → daily total */
  leaderboard: (day: DayKey) => `lb:${day}`,

  /** zset: dayKey → epoch (days that have a finished crowd colour) */
  dictionaryDays: () => 'dict:days',

  /** zset: word → votes (community suggestions for future days) */
  suggestions: () => 'suggest:words',
  /** JSON string[] – mod-curated queue that overrides the built-in word bank */
  wordQueue: () => 'words:queue',
} as const;
