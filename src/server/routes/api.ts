/**
 * Public API used by the game client. Shapes come from src/shared/api.ts.
 * OWNER: Member A (server). Keep handlers thin – logic lives in ../core.
 */
import { Hono, type Context } from 'hono';
import { context, reddit, redis } from '@devvit/web/server';
import {
  ROUTES,
  type ArchiveEntry,
  type ArchiveResponse,
  type DayKey,
  type DaySummary,
  type ErrorResponse,
  type GuessResponse,
  type InitResponse,
  type LeaderboardResponse,
  type ShareResponse,
  type TryResult,
} from '../../shared/api';
import { isFinished, isSolved, placeFeedback, sanitizeGuess, scoreDay, shareGrid, yearFeedback } from '../../shared/geo';
import { MAX_TRIES, puzzleNumber, todayKey } from '../../shared/game';
import { getCrowdStats, getCrowdTotals, getPlayersToday, recordFinish, recordFirstGuess } from '../core/crowd';
import { getDayForPost } from '../core/post';
import { EMPTY_STATS, completeDay, getPlayerStats, getPlayerTries, savePlayerTries } from '../core/player';
import { getRank, getTop, submitScore } from '../core/leaderboard';
import { getPuzzleForDay, peekPuzzle, toAnswer, toPrompt, type Puzzle } from '../core/puzzles';
import { shareResult } from '../core/comments';
import { keys } from '../core/keys';

export const api = new Hono();

const fail = (c: Context, message: string, status: 400 | 401 | 404 | 500 = 400) =>
  c.json<ErrorResponse>({ status: 'error', message }, status);

/** Strip "/api" – Hono routes here are mounted under /api in index.ts. */
const path = (full: string) => full.replace(/^\/api/, '');

/** Everything the end screen needs. Only call once the player's day is over. */
const buildSummary = async (day: DayKey, puzzle: Puzzle, tries: TryResult[], userId: string): Promise<DaySummary> => {
  const username = (await reddit.getCurrentUsername()) ?? userId;
  const [stats, rank, total] = await Promise.all([
    getPlayerStats(userId),
    getRank(day, username),
    redis.zCard(keys.leaderboard(day)),
  ]);
  const percentile = rank && total > 1 ? Math.round((100 * (total - rank.rank)) / (total - 1)) : null;
  return {
    answer: toAnswer(puzzle),
    score: scoreDay(tries),
    solved: isSolved(tries),
    stats,
    rank: rank?.rank ?? null,
    crowd: await getCrowdStats(day, percentile),
    grid: shareGrid(tries),
  };
};

api.get(path(ROUTES.init), async (c) => {
  const { postId, userId } = context;
  if (!postId) return fail(c, 'postId missing from context');

  const day = await getDayForPost(postId);
  const [puzzle, username, playersToday] = await Promise.all([
    getPuzzleForDay(day),
    reddit.getCurrentUsername(),
    getPlayersToday(day),
  ]);
  const tries = userId ? await getPlayerTries(day, userId) : [];
  const stats = userId ? await getPlayerStats(userId) : EMPTY_STATS;
  const summary = userId && isFinished(tries) ? await buildSummary(day, puzzle, tries, userId) : null;

  return c.json<InitResponse>({
    type: 'init',
    postId,
    dayKey: day,
    puzzleNumber: puzzleNumber(day),
    username: username ?? null,
    puzzle: toPrompt(puzzle),
    tries,
    summary,
    stats,
    playersToday,
  });
});

api.post(path(ROUTES.guess), async (c) => {
  const { postId, userId } = context;
  if (!postId || !userId) return fail(c, 'Log in to play', 401);

  const guess = sanitizeGuess(await c.req.json<unknown>());
  if (!guess) return fail(c, 'Invalid guess');

  const day = await getDayForPost(postId);
  const puzzle = await getPuzzleForDay(day);
  // TODO(Member A): two taps at once could both append a try. Guard with redis.watch()/multi or a short lock.
  const tries = await getPlayerTries(day, userId);

  if (isFinished(tries)) {
    // Already done today: answer idempotently instead of erroring.
    return c.json<GuessResponse>({
      type: 'guess',
      result: tries[tries.length - 1]!,
      tries,
      triesLeft: 0,
      summary: await buildSummary(day, puzzle, tries, userId),
    });
  }

  const result: TryResult = {
    tryNumber: tries.length + 1,
    guess,
    year: yearFeedback(guess.year, puzzle.year),
    place: placeFeedback(guess.location, guess.country, puzzle.location, puzzle.country),
  };
  const next = [...tries, result];
  await savePlayerTries(day, userId, next);
  if (next.length === 1) await recordFirstGuess(day, guess, userId);

  let summary: DaySummary | null = null;
  if (isFinished(next)) {
    const { total } = scoreDay(next);
    const username = (await reddit.getCurrentUsername()) ?? userId;
    const { firstTime } = await completeDay(day, userId, total);
    if (firstTime) await Promise.all([submitScore(day, username, total), recordFinish(day, total)]);
    // TODO(Member A): update flair here (core/flair.ts), in a try/catch.
    summary = await buildSummary(day, puzzle, next, userId);
  }

  return c.json<GuessResponse>({ type: 'guess', result, tries: next, triesLeft: MAX_TRIES - next.length, summary });
});

api.post(path(ROUTES.share), async (c) => {
  const { postId, userId } = context;
  if (!postId || !userId) return fail(c, 'Log in to share', 401);
  const day = await getDayForPost(postId);
  const tries = await getPlayerTries(day, userId);
  if (!isFinished(tries)) return fail(c, 'Finish the puzzle first');
  const username = (await reddit.getCurrentUsername()) ?? 'someone';
  const commentUrl = await shareResult(day, username, tries.length, isSolved(tries), scoreDay(tries).total, shareGrid(tries));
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

/** Past days only (never today's answer). Newest first. */
api.get(path(ROUTES.archive), async (c) => {
  const today = todayKey();
  const days = (await redis.zRange(keys.archiveDays(), 0, 59, { by: 'rank', reverse: true }))
    .map((d) => d.member)
    .filter((d) => d < today);

  const entries = await Promise.all(
    days.map(async (day): Promise<ArchiveEntry | null> => {
      const [puzzle, totals] = await Promise.all([peekPuzzle(day), getCrowdTotals(day)]);
      if (!puzzle) return null;
      return {
        dayKey: day,
        puzzleNumber: puzzleNumber(day),
        image: puzzle.image,
        answer: toAnswer(puzzle),
        players: totals.players,
        averageScore: totals.averageScore,
      };
    })
  );
  return c.json<ArchiveResponse>({ type: 'archive', entries: entries.filter((e): e is ArchiveEntry => e !== null) });
});
