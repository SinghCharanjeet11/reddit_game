/**
 * Scheduled jobs (registered in devvit.json → "scheduler").
 * The daily post MUST keep working with nobody at the keyboard –
 * judging runs Dec 9–16 and we cannot push code then.
 */
import { Hono } from 'hono';
import { refreshPinnedLeaderboard } from '../core/comments';
import { createDailyPost } from '../core/post';
import { addDays, todayKey } from '../../shared/game';

export const scheduler = new Hono();

scheduler.post('/daily-post', async (c) => {
  try {
    const { id, created } = await createDailyPost(todayKey());
    console.log(`daily-post: ${created ? 'created' : 'already existed'} ${id}`);
    return c.json({ status: 'ok' }, 200);
  } catch (err) {
    console.error('daily-post failed', err);
    return c.json({ status: 'error' }, 500);
  }
});

/**
 * Every hour: refresh the top players in today's pinned comment. In the first run after
 * midnight UTC, also write yesterday's final standings into yesterday's post.
 */
scheduler.post('/leaderboard-hourly', async (c) => {
  try {
    const today = todayKey();
    const now = await refreshPinnedLeaderboard(today);
    const last =
      new Date().getUTCHours() === 0 ? await refreshPinnedLeaderboard(addDays(today, -1), true) : 'skipped';
    console.log(`leaderboard-hourly: today ${now}, yesterday ${last}`);
    return c.json({ status: 'ok' }, 200);
  } catch (err) {
    console.error('leaderboard-hourly failed', err);
    return c.json({ status: 'error' }, 500);
  }
});
