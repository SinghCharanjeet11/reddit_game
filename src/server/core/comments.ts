/**
 * Comment integration – the "Reddit-y" part.
 *
 * Devvit rule (from the judges' session): the app creates ONE pinned comment
 * per post, and player scores go as REPLIES to it – never as top-level comments.
 */
import { reddit, redis } from '@devvit/web/server';
import type { DayKey } from '../../shared/api';
import { GAME_NAME, MAX_TRIES, puzzleNumber } from '../../shared/game';
import { keys } from './keys';

export const createPinnedComment = async (
  postId: `t3_${string}` | string,
  day: DayKey
) => {
  try {
    const comment = await reddit.submitComment({
      id: postId as `t3_${string}`,
      text:
        `📸 **${GAME_NAME} #${puzzleNumber(day)}**: share your grid as a reply here.\n\n` +
        `Talking clues? Hide them in spoiler tags like this: \`>!it's the tram!<\``,
    });
    await comment.distinguish(true); // distinguish + sticky
    await redis.set(keys.dayPinnedComment(day), comment.id);
  } catch (err) {
    console.error('createPinnedComment failed', err);
  }
};

/**
 * Posts a player's spoiler-free grid as a reply under the pinned comment, from the
 * player's own account (Devvit "User Actions": devvit.json → permissions.reddit.asUser).
 * Reddit's required pattern for score comments: only after an explicit tap on a clearly
 * labelled button ("Comment my score"), as a reply to one stickied comment, never
 * required to keep playing. Until the app is approved, Reddit posts these from the app
 * account for everyone except the app owner, which is why the text names the player.
 */
export const shareResult = async (
  day: DayKey,
  username: string,
  triesUsed: number,
  solved: boolean,
  total: number,
  grid: string
): Promise<string | null> => {
  const pinned = await redis.get(keys.dayPinnedComment(day));
  if (!pinned) return null;
  const tries = solved ? `${triesUsed}/${MAX_TRIES}` : `X/${MAX_TRIES}`;
  const comment = await reddit.submitComment({
    id: pinned as `t1_${string}`,
    runAs: 'USER',
    text: `u/${username} · ${GAME_NAME} #${puzzleNumber(day)} · ${tries} · **${total}** pts\n\n${grid.replace('\n', '  \n')}`,
  });
  return comment.permalink ? `https://reddit.com${comment.permalink}` : null;
};
