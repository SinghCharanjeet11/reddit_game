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
  /** dayKey → what the pinned comment's leaderboard last showed (skip edits when unchanged) */
  dayPinnedBoard: (day: DayKey) => `day:pinned:board:${day}`,
  /** JSON Puzzle – the full puzzle for a day, frozen once the day starts */
  dayPuzzle: (day: DayKey) => `day:puzzle:${day}`,

  /** hash: decade bucket → count of first-try years */
  crowdYears: (day: DayKey) => `crowd:years:${day}`,
  /** zset with random scores → cheap random sample of first-try pins */
  crowdPins: (day: DayKey) => `crowd:pins:${day}`,
  /** hash: players (started), finished, totalScore */
  crowdTotals: (day: DayKey) => `crowd:totals:${day}`,

  /** JSON TryResult[] – a player's tries for one day */
  playerTries: (day: DayKey, userId: string) => `player:tries:${day}:${userId}`,
  /** hash: streak, bestStreak, gamesPlayed, totalScore, lastDay */
  playerStats: (userId: string) => `player:stats:${userId}`,
  /** hash: dayKey → daily total (every day a player finished, old posts included) */
  playerDays: (userId: string) => `player:days:${userId}`,
  /** short-lived counter that stops two guesses being processed at once */
  playerLock: (day: DayKey, userId: string) => `player:lock:${day}:${userId}`,
  /** counter (one share per day); `${key}:url` holds the comment link */
  playerShare: (day: DayKey, userId: string) => `player:share:${day}:${userId}`,
  /** hash: stampId → dayKey it was earned */
  playerStamps: (userId: string) => `player:stamps:${userId}`,
  /** hash: country code → dayKey the player first found a place there */
  playerCountries: (userId: string) => `player:countries:${userId}`,
  /** "1" once the player joined the subreddit from the game */
  playerJoined: (userId: string) => `player:joined:${userId}`,
  /** Devvit Journeys id for this player's run at a day (expires after 2 days). */
  playerJourney: (day: DayKey, userId: string) =>
    `player:journey:${day}:${userId}`,

  /** zset: username → daily total */
  leaderboard: (day: DayKey) => `lb:${day}`,

  /** zset: dayKey → epoch (days that have a post, for the archive) */
  archiveDays: () => 'archive:days',

  /** JSON Puzzle[] – mod-curated queue that is used before the built-in photo bank */
  puzzleQueue: () => 'puzzles:queue',
} as const;
