/**
 * User flair – shows a player's explorer level and streak next to their name in the subreddit.
 * Flair must never break the game: every call is wrapped in try/catch.
 */
import { context, reddit } from '@devvit/web/server';
import type { PlayerStats } from '../../shared/api';

/** Levels by average daily total (max is MAX_DAILY_SCORE = 240). Tune once real scores come in. */
const LEVELS = [
  { min: 180, name: 'Time Traveller', background: '#8a5a00' },
  { min: 120, name: 'Explorer', background: '#2b6f77' },
  { min: 0, name: 'Tourist', background: '#6b6257' },
] as const;

export const levelFor = (stats: PlayerStats) => LEVELS.find((l) => stats.averageScore >= l.min) ?? LEVELS[2];

export const flairTextFor = (stats: PlayerStats): string => {
  const level = levelFor(stats).name;
  return stats.streak > 1 ? `${level} · 🔥${stats.streak}` : level;
};

export const updateFlair = async (username: string, stats: PlayerStats) => {
  const subredditName = context.subredditName;
  if (!subredditName) return;
  try {
    await reddit.setUserFlair({
      subredditName,
      username,
      text: flairTextFor(stats),
      backgroundColor: levelFor(stats).background,
      textColor: 'light',
    });
  } catch (err) {
    console.error('updateFlair failed', err);
  }
};
