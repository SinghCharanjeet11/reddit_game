/**
 * Comment integration – the "Reddit-y" part.
 *
 * Devvit rule (from the judges' session): the app creates ONE pinned comment
 * per post, and player scores go as REPLIES to it – never as top-level comments.
 */
import { reddit, redis } from '@devvit/web/server';
import type { DayKey, PlayerResult } from '../../shared/api';
import { GAME_NAME, puzzleNumber } from '../../shared/game';
import { keys } from './keys';

export const createPinnedComment = async (postId: `t3_${string}` | string, day: DayKey) => {
  try {
    const comment = await reddit.submitComment({
      id: postId as `t3_${string}`,
      text: `🎨 **${GAME_NAME} #${puzzleNumber(day)}** — share your palette as a reply here, then argue about why "Monday" is clearly grey.`,
    });
    await comment.distinguish(true); // distinguish + sticky
    await redis.set(keys.dayPinnedComment(day), comment.id);
  } catch (err) {
    console.error('createPinnedComment failed', err);
  }
};

/**
 * Posts a player's result as a reply under the pinned comment.
 * TODO(Member A):
 *  - decide: post as the app account (simple) or as the user (needs user-action
 *    permission in devvit.json – check Devvit docs "runAs").
 *  - pretty text format (emoji squares? colour names?).
 */
export const shareResult = async (
  day: DayKey,
  username: string,
  results: PlayerResult[],
  total: number
): Promise<string | null> => {
  const pinned = await redis.get(keys.dayPinnedComment(day));
  if (!pinned) return null;
  const lines = results.map((r) => `${'🟩'.repeat(Math.round(r.score / 20)).padEnd(5, '⬜')} ${r.score}`);
  const comment = await reddit.submitComment({
    id: pinned as `t1_${string}`,
    text: `u/${username} scored **${total}** on ${GAME_NAME} #${puzzleNumber(day)}\n\n${lines.join('  \n')}`,
  });
  return comment.permalink ? `https://reddit.com${comment.permalink}` : null;
};
