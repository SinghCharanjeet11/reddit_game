/** Moderator menu actions (registered in devvit.json → "menu"). */
import { Hono } from 'hono';
import type { UiResponse } from '@devvit/web/shared';
import { context } from '@devvit/web/server';
import { createDailyPost } from '../core/post';

export const menu = new Hono();

/** Manually create today's post (the scheduler does this automatically at 00:00 UTC). */
menu.post('/post-create', async (c) => {
  try {
    const { id } = await createDailyPost();
    return c.json<UiResponse>(
      { navigateTo: `https://reddit.com/r/${context.subredditName}/comments/${id}` },
      200
    );
  } catch (error) {
    console.error(`Error creating post: ${error}`);
    return c.json<UiResponse>({ showToast: 'Failed to create post' }, 400);
  }
});

/** Opens the "queue words" form for moderators. */
menu.post('/queue-words', async (c) => {
  return c.json<UiResponse>(
    {
      showForm: {
        name: 'queueWordsForm',
        form: {
          title: 'Queue upcoming words',
          description: 'Comma-separated. Every 5 words become one future day.',
          fields: [{ name: 'words', label: 'Words', type: 'paragraph' }],
        },
      },
    },
    200
  );
});
