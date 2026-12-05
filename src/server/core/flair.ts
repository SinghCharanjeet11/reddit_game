/**
 * User flair – shows a player's explorer level next to their name.
 *
 * TODO(Member A):
 *  - tune the levels once real scores come in (max daily total is MAX_DAILY_SCORE)
 *  - call reddit.setUserFlair({ subredditName, username, text, backgroundColor, textColor })
 *    from api.ts when a day ends (wrap in try/catch – flair must never break the game).
 */
import type { PlayerStats } from '../../shared/api';

export const flairTextFor = (stats: PlayerStats): string => {
  const level =
    stats.averageScore >= 180 ? 'Time Traveller' : stats.averageScore >= 120 ? 'Explorer' : 'Tourist';
  return stats.streak > 1 ? `${level} · 🔥${stats.streak}` : level;
};
