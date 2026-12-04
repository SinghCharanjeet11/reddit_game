/** Form submissions (registered in devvit.json → "forms"). */
import { Hono } from 'hono';
import type { UiResponse } from '@devvit/web/shared';
import { redis } from '@devvit/web/server';
import { keys } from '../core/keys';

export const forms = new Hono();

forms.post('/queue-words', async (c) => {
  const { words } = await c.req.json<{ words?: string }>();
  const list = (words ?? '')
    .split(',')
    .map((w) => w.trim())
    .filter((w) => w.length > 0 && w.length <= 40);

  const existing = await redis.get(keys.wordQueue());
  const queue: string[] = existing ? JSON.parse(existing) : [];
  await redis.set(keys.wordQueue(), JSON.stringify([...queue, ...list]));

  return c.json<UiResponse>({ showToast: `Queued ${list.length} words` }, 200);
});
