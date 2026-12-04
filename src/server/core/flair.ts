/**
 * User flair – shows a player's "hivemind level" next to their name.
 *
 * TODO(Member A):
 *  - pick levels, e.g. avg score 0-39 "Rebel", 40-69 "Blender", 70+ "Hivemind", plus 🔥streak
 *  - call reddit.setUserFlair({ subredditName, username, text, backgroundColor, textColor })
 *    from api.ts after /finish (wrap in try/catch – flair must never break the game).
 */
import type { PlayerStats } from '../../shared/api';

export const flairTextFor = (stats: PlayerStats): string => {
  const level = stats.averageScore >= 70 ? 'Hivemind' : stats.averageScore >= 40 ? 'Blender' : 'Rebel';
  return stats.streak > 1 ? `${level} · 🔥${stats.streak}` : level;
};
