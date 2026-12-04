/**
 * Public API used by the game client. Shapes come from src/shared/api.ts.
 * OWNER: Member A (server). Keep handlers thin – logic lives in ../core.
 */
import { Hono, type Context } from 'hono';
import { context, reddit, redis } from '@devvit/web/server';
import {
  ROUTES,
  type BonusResponse,
  type DictionaryResponse,
  type ErrorResponse,
  type FinishResponse,
  type InitResponse,
  type LeaderboardResponse,
  type PickResponse,
  type ShareResponse,
  type SuggestResponse,
} from '../../shared/api';
import { distance, sanitize, scoreFromDistance, meanOf } from '../../shared/color';
import { WORDS_PER_DAY, puzzleNumber } from '../../shared/game';
import { getCrowdStats, getCrowdSum, recordPick } from '../core/crowd';
import { getDayForPost } from '../core/post';
import { getPlayerResults, getPlayerStats, savePlayerResult, completeDay } from '../core/player';
import { getRank, getTop, submitScore } from '../core/leaderboard';
import { getWordsForDay } from '../core/words';
import { shareResult } from '../core/comments';
import { keys } from '../core/keys';

export const api = new Hono();

const fail = (c: Context, message: string, status: 400 | 401 | 404 | 500 = 400) =>
  c.json<ErrorResponse>({ status: 'error', message }, status);

/** Strip "/api" – Hono routes here are mounted under /api in index.ts. */
const path = (full: string) => full.replace(/^\/api/, '');

api.get(path(ROUTES.init), async (c) => {
  const { postId, userId } = context;
  if (!postId) return fail(c, 'postId missing from context');

  const day = await getDayForPost(postId);
  const [words, username] = await Promise.all([getWordsForDay(day), reddit.getCurrentUsername()]);
  const results = userId ? await getPlayerResults(day, userId) : [];
  const stats = userId
    ? await getPlayerStats(userId)
    : { streak: 0, bestStreak: 0, gamesPlayed: 0, averageScore: 0 };

  return c.json<InitResponse>({
    type: 'init',
    postId,
    dayKey: day,
    puzzleNumber: puzzleNumber(day),
    username: username ?? null,
    words: words.map((word, index) => ({ index, word })),
    results: results.length ? results : null, // partial results let a player resume mid-puzzle
    stats,
    bonus: null, // TODO(Member A): build from yesterday's crowd means (see dictionary)
  });
});

api.post(path(ROUTES.pick), async (c) => {
  const { postId, userId } = context;
  if (!postId || !userId) return fail(c, 'Log in to play', 401);

  const body = await c.req.json<unknown>();
  const index = typeof body === 'object' && body !== null ? (body as { index?: unknown }).index : undefined;
  const color = sanitize(typeof body === 'object' && body !== null ? (body as { color?: unknown }).color : null);
  if (typeof index !== 'number' || index < 0 || index >= WORDS_PER_DAY || !color) {
    return fail(c, 'Invalid pick');
  }

  const day = await getDayForPost(postId);
  const already = (await getPlayerResults(day, userId)).find((r) => r.index === index);
  if (already) {
    return c.json<PickResponse>({ type: 'pick', result: already, crowd: await getCrowdStats(day, index) });
  }

  // Score against the crowd *before* adding this pick (so you can't match yourself).
  const before = meanOf(await getCrowdSum(day, index));
  const score = before ? scoreFromDistance(distance(color, before)) : 100; // first player sets the tone
  const result = { index, color, score };

  await Promise.all([recordPick(day, index, color, userId), savePlayerResult(day, userId, result)]);
  return c.json<PickResponse>({ type: 'pick', result, crowd: await getCrowdStats(day, index) });
});

api.post(path(ROUTES.finish), async (c) => {
  const { postId, userId } = context;
  if (!postId || !userId) return fail(c, 'Log in to play', 401);

  const day = await getDayForPost(postId);
  const results = await getPlayerResults(day, userId);
  if (results.length < WORDS_PER_DAY) return fail(c, 'Puzzle not finished yet');

  const total = results.reduce((s, r) => s + r.score, 0);
  const username = (await reddit.getCurrentUsername()) ?? userId;
  const [stats] = await Promise.all([completeDay(day, userId, Math.round(total / WORDS_PER_DAY)), submitScore(day, username, total)]);
  const crowdMeans = await Promise.all(results.map(async (r) => meanOf(await getCrowdSum(day, r.index))));
  const rank = await getRank(day, username);
  // TODO(Member A): update flair here (core/flair.ts) and mark dictionary day.

  return c.json<FinishResponse>({ type: 'finish', totalScore: total, results, crowdMeans, stats, rank: rank?.rank ?? null });
});

api.post(path(ROUTES.share), async (c) => {
  const { postId, userId } = context;
  if (!postId || !userId) return fail(c, 'Log in to share', 401);
  const day = await getDayForPost(postId);
  const results = await getPlayerResults(day, userId);
  const username = (await reddit.getCurrentUsername()) ?? 'someone';
  const total = results.reduce((s, r) => s + r.score, 0);
  const commentUrl = await shareResult(day, username, results, total);
  return c.json<ShareResponse>({ type: 'share', commentUrl });
});

api.get(path(ROUTES.leaderboard), async (c) => {
  const { postId } = context;
  if (!postId) return fail(c, 'postId missing');
  const day = await getDayForPost(postId);
  const username = await reddit.getCurrentUsername();
  const [entries, me] = await Promise.all([getTop(day), username ? getRank(day, username) : null]);
  return c.json<LeaderboardResponse>({ type: 'leaderboard', dayKey: day, entries, me });
});

api.post(path(ROUTES.bonus), async (c) => {
  // TODO(Member A): validate guess against the real word for body.dayKey.
  return c.json<BonusResponse>({ type: 'bonus', correct: false, answer: '' });
});

api.get(path(ROUTES.dictionary), async (c) => {
  // TODO(Member A): read keys.dictionaryDays(), then each day's words + crowd means.
  void keys;
  return c.json<DictionaryResponse>({ type: 'dictionary', entries: [] });
});

api.post(path(ROUTES.suggest), async (c) => {
  const { word } = await c.req.json<{ word?: unknown }>();
  const clean = typeof word === 'string' ? word.trim().slice(0, 40) : '';
  if (clean.length < 2) return c.json<SuggestResponse>({ type: 'suggest', accepted: false, message: 'Too short' });
  // TODO(Member A): profanity filter + per-user rate limit.
  await redis.zIncrBy(keys.suggestions(), clean.toLowerCase(), 1);
  return c.json<SuggestResponse>({ type: 'suggest', accepted: true, message: 'Thanks! The community will vote on it.' });
});
