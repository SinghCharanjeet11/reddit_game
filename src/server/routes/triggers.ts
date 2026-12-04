/** Lifecycle triggers (registered in devvit.json → "triggers"). */
import { Hono } from 'hono';
import type { TriggerResponse } from '@devvit/web/shared';
import { context } from '@devvit/web/server';
import { createDailyPost } from '../core/post';

export const triggers = new Hono();

/** On install, create today's post right away so the sub is never empty. */
triggers.post('/on-app-install', async (c) => {
  try {
    const { id } = await createDailyPost();
    return c.json<TriggerResponse>(
      { status: 'success', message: `Daily post ${id} ready in r/${context.subredditName}` },
      200
    );
  } catch (error) {
    console.error(`Error creating post: ${error}`);
    return c.json<TriggerResponse>({ status: 'error', message: 'Failed to create post' }, 400);
  }
});
