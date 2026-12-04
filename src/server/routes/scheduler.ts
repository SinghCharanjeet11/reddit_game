/**
 * Scheduled jobs (registered in devvit.json → "scheduler").
 * The daily post MUST keep working with nobody at the keyboard –
 * judging runs Dec 9–16 and we cannot push code then.
 */
import { Hono } from 'hono';
import { createDailyPost } from '../core/post';
import { todayKey } from '../../shared/game';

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
