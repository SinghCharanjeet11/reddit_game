/** Creating the daily post and mapping posts ⇄ days. */
import { reddit, redis } from '@devvit/web/server';
import type { DayKey } from '../../shared/api';
import { GAME_NAME, puzzleNumber, todayKey } from '../../shared/game';
import { createPinnedComment } from './comments';
import { keys } from './keys';
import { getPuzzleForDay } from './puzzles';

/**
 * Creates the post for `day` unless it already exists (safe to call twice –
 * the scheduler, the install trigger and the mod menu all call this).
 */
export const createDailyPost = async (day: DayKey = todayKey()) => {
  const existing = await redis.get(keys.dayPost(day));
  if (existing) return { id: existing, created: false };

  await getPuzzleForDay(day); // freeze the photo now

  const post = await reddit.submitCustomPost({
    title: `${GAME_NAME} #${puzzleNumber(day)}: guess the year and the place of this photo`,
  });

  await Promise.all([
    redis.set(keys.dayPost(day), post.id),
    redis.set(keys.postDay(post.id), day),
    redis.zAdd(keys.archiveDays(), { member: day, score: Date.parse(`${day}T00:00:00Z`) }),
  ]);
  await createPinnedComment(post.id, day);
  return { id: post.id, created: true };
};

/** Which puzzle does this post show? Unknown posts fall back to today. */
export const getDayForPost = async (postId: string): Promise<DayKey> =>
  (await redis.get(keys.postDay(postId))) ?? todayKey();
