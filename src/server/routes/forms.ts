/** Form submissions (registered in devvit.json → "forms"). */
import { Hono } from 'hono';
import type { UiResponse } from '@devvit/web/shared';
import { enqueuePuzzle, type Puzzle } from '../core/puzzles';
import { YEAR_MAX, YEAR_MIN } from '../../shared/game';

export const forms = new Hono();

type QueuePhotoValues = Partial<
  Record<
    | 'upload'
    | 'image'
    | 'year'
    | 'lat'
    | 'lng'
    | 'place'
    | 'country'
    | 'title'
    | 'credit'
    | 'sourceUrl',
    string
  >
>;

/**
 * Moderators add a photo puzzle for an upcoming day. The photo is either uploaded through
 * the form's image field (Reddit hosts it and returns its URL; WebP comes back as JPEG)
 * or given as a path inside the app / a URL.
 */
forms.post('/queue-photo', async (c) => {
  const v = await c.req.json<QueuePhotoValues>();
  const year = Number(v.year);
  const lat = Number(v.lat);
  const lng = Number(v.lng);
  const country = (v.country ?? '').trim().toUpperCase();
  const image = v.upload?.trim() || v.image?.trim() || '';

  const problems = [
    !image && 'photo (upload one or give a path)',
    !(Number.isInteger(year) && year >= YEAR_MIN && year <= YEAR_MAX) && 'year',
    !(Number.isFinite(lat) && Math.abs(lat) <= 90) && 'lat',
    !(Number.isFinite(lng) && Math.abs(lng) <= 180) && 'lng',
    !/^[A-Z]{2}$/.test(country) && 'country (2 letters)',
    !v.place?.trim() && 'place',
    !v.credit?.trim() && 'credit',
  ].filter(Boolean);
  if (problems.length)
    return c.json<UiResponse>(
      { showToast: `Check: ${problems.join(', ')}` },
      200
    );

  const puzzle: Puzzle = {
    id: `mod-${Date.now()}`,
    image,
    focus: { x: 0.5, y: 0.5 },
    teaser: null,
    year,
    location: { lat, lng },
    place: v.place!.trim(),
    country,
    title: v.title?.trim() || v.place!.trim(),
    credit: v.credit!.trim(),
    sourceUrl: v.sourceUrl?.trim() ?? '',
  };
  const position = await enqueuePuzzle(puzzle);
  return c.json<UiResponse>(
    { showToast: `Queued. It will run ${position} day(s) from now.` },
    200
  );
});
