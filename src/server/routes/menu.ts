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
      {
        navigateTo: `https://reddit.com/r/${context.subredditName}/comments/${id}`,
      },
      200
    );
  } catch (error) {
    console.error(`Error creating post: ${error}`);
    return c.json<UiResponse>({ showToast: 'Failed to create post' }, 400);
  }
});

/** Opens the "queue a photo" form for moderators. */
menu.post('/queue-photo', async (c) => {
  return c.json<UiResponse>(
    {
      showForm: {
        name: 'queuePhotoForm',
        form: {
          title: 'Queue a photo puzzle',
          description:
            'Public-domain or openly licensed photos only. Check the year and place against the archive record.',
          fields: [
            {
              name: 'upload',
              label: 'Upload the photo (PNG, JPEG or WebP)',
              type: 'image',
            },
            {
              name: 'image',
              label: '…or a path in the app (photos/<id>.webp) or a URL',
              type: 'string',
            },
            {
              name: 'year',
              label: 'Year taken',
              type: 'string',
              required: true,
            },
            {
              name: 'lat',
              label: 'Latitude (e.g. 48.8584)',
              type: 'string',
              required: true,
            },
            {
              name: 'lng',
              label: 'Longitude (e.g. 2.2945)',
              type: 'string',
              required: true,
            },
            {
              name: 'place',
              label: 'Place name',
              type: 'string',
              required: true,
            },
            {
              name: 'country',
              label: 'Country code (2 letters, e.g. FR)',
              type: 'string',
              required: true,
            },
            { name: 'title', label: 'What the photo shows', type: 'string' },
            {
              name: 'credit',
              label: 'Credit and licence',
              type: 'string',
              required: true,
            },
            { name: 'sourceUrl', label: 'Archive link', type: 'string' },
          ],
        },
      },
    },
    200
  );
});
