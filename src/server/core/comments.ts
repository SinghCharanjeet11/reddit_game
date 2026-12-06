/**
 * Comment integration – the "Reddit-y" part.
 *
 * Devvit rule (from the judges' session): the app creates ONE pinned comment
 * per post, and player scores go as REPLIES to it – never as top-level comments.
 */
import { reddit, redis } from '@devvit/web/server';
import type { DayKey } from '../../shared/api';
import { GAME_NAME, MAX_TRIES, puzzleNumber } from '../../shared/game';
import { getTop } from './leaderboard';
import { keys } from './keys';

/** How many names the pinned comment lists. */
export const PINNED_TOP = 5;

/** Reddit markdown would turn the underscores in names like sepia_steve into italics. */
const escapeName = (name: string) => name.replace(/[\\`*_~>[\]^|]/g, (c) => `\\${c}`);

/**
 * The pinned comment's text: the invitation to share, today's top players (refreshed
 * every hour by the scheduler) and the spoiler-tag tip. Names are written without "u/",
 * so editing the comment never pings anyone.
 */
export const pinnedText = (
  day: DayKey,
  board: { entries: { username: string; score: number }[]; at: Date; final: boolean } | null
) => {
  const intro = `📸 **${GAME_NAME} #${puzzleNumber(day)}**: share your grid as a reply here.`;
  const tip = `Talking clues? Hide them in spoiler tags like this: \`>!it's the tram!<\``;
  if (!board) return `${intro}\n\n${tip}`;
  const hour = `${String(board.at.getUTCHours()).padStart(2, '0')}:${String(board.at.getUTCMinutes()).padStart(2, '0')} UTC`;
  const heading = board.final
    ? `**🏆 Final top ${PINNED_TOP}**`
    : `**🏆 Top ${PINNED_TOP} so far** (updated every hour, last at ${hour})`;
  const rows = board.entries.length
    ? board.entries.map((e, i) => `${i + 1}. ${escapeName(e.username)} · **${e.score}** pts`).join('\n')
    : '*Nobody has finished yet. Be the first!*';
  return `${intro}\n\n${heading}\n\n${rows}\n\n${tip}`;
};

/**
 * Rewrites the pinned comment with the current top players. Skips the edit when nothing
 * changed since the last run, so a quiet day makes no Reddit calls at all.
 * `final` marks the standings once the day is over.
 */
export const refreshPinnedLeaderboard = async (
  day: DayKey,
  final = false
): Promise<'updated' | 'unchanged' | 'no-comment'> => {
  const id = await redis.get(keys.dayPinnedComment(day));
  if (!id) return 'no-comment';
  const entries = await getTop(day, PINNED_TOP);
  const signature = JSON.stringify([final, entries.map((e) => [e.username, e.score])]);
  if ((await redis.get(keys.dayPinnedBoard(day))) === signature) return 'unchanged';
  const comment = await reddit.getCommentById(id as `t1_${string}`);
  await comment.edit({ text: pinnedText(day, { entries, at: new Date(), final }) });
  await redis.set(keys.dayPinnedBoard(day), signature);
  return 'updated';
};

export const createPinnedComment = async (
  postId: `t3_${string}` | string,
  day: DayKey
) => {
  try {
    const comment = await reddit.submitComment({
      id: postId as `t3_${string}`,
      text: pinnedText(day, null),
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
