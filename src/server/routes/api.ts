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
  type Guess,
  type ErrorResponse,
  type GuessResponse,
  type InitResponse,
  type LeaderboardResponse,
  type ShareResponse,
  type SubscribeResponse,
  type TryResult,
} from '../../shared/api';
import {
  isFinished,
  isSolved,
  placeFeedback,
  sanitizeGuess,
  scoreDay,
  shareGrid,
  yearFeedback,
} from '../../shared/geo';
import { MAX_TRIES, puzzleNumber, todayKey } from '../../shared/game';
import {
  getCrowdStats,
  getCrowdTotals,
  getPlayersToday,
  recordFinish,
  recordFirstGuess,
} from '../core/crowd';
import { getDayForPost } from '../core/post';
import {
  EMPTY_STATS,
  completeDay,
  getPlayerStats,
  awardStamps,
  getPlayerTries,
  savePlayerTries,
  tryLock,
  unlock,
} from '../core/player';
import { updateFlair } from '../core/flair';
import { getRank, getTop, submitScore } from '../core/leaderboard';
import {
  getPuzzleForDay,
  peekPuzzle,
  toAnswer,
  toPrompt,
  type Puzzle,
} from '../core/puzzles';
import { shareResult } from '../core/comments';
import { appReady, trackGuess } from '../core/journeys';
import { keys } from '../core/keys';

export const api = new Hono();

const fail = (
  c: Context,
  message: string,
  status: 400 | 401 | 404 | 409 | 500 = 400
) => c.json<ErrorResponse>({ status: 'error', message }, status);

/** Strip "/api" – Hono routes here are mounted under /api in index.ts. */
const path = (full: string) => full.replace(/^\/api/, '');

/** Everything the end screen needs. Only call once the player's day is over. */
const buildSummary = async (
  day: DayKey,
  puzzle: Puzzle,
  tries: TryResult[],
  userId: string
): Promise<DaySummary> => {
  const username = (await reddit.getCurrentUsername()) ?? userId;
  const [stats, rank, total] = await Promise.all([
    getPlayerStats(userId),
    getRank(day, username),
    redis.zCard(keys.leaderboard(day)),
  ]);
  const percentile =
    rank && total > 1
      ? Math.round((100 * (total - rank.rank)) / (total - 1))
      : null;
  return {
    answer: toAnswer(puzzle),
    score: scoreDay(tries),
    solved: isSolved(tries),
    stats,
    rank: rank?.rank ?? null,
    crowd: await getCrowdStats(day, percentile),
    grid: shareGrid(tries),
    newStamps: stats.stamps.filter((s) => s.day === day).map((s) => s.id),
  };
};

api.get(path(ROUTES.init), async (c) => {
  const { postId, userId } = context;
  if (!postId) return fail(c, 'postId missing from context');

  const day = await getDayForPost(postId);
  const [puzzle, username, playersToday, joined] = await Promise.all([
    getPuzzleForDay(day),
    reddit.getCurrentUsername(),
    getPlayersToday(day),
    userId ? redis.get(keys.playerJoined(userId)) : undefined,
  ]);
  const tries = userId ? await getPlayerTries(day, userId) : [];
  const stats = userId ? await getPlayerStats(userId) : EMPTY_STATS;
  const summary =
    userId && isFinished(tries)
      ? await buildSummary(day, puzzle, tries, userId)
      : null;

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
    joined: joined === '1',
  });
});

api.post(path(ROUTES.guess), async (c) => {
  const { postId, userId } = context;
  if (!postId || !userId) return fail(c, 'Log in to play', 401);

  const guess = sanitizeGuess(await c.req.json<unknown>());
  if (!guess) return fail(c, 'Invalid guess');

  const day = await getDayForPost(postId);
  if (!(await tryLock(day, userId)))
    return fail(c, 'Already checking your last guess', 409);
  try {
    return await handleGuess(c, day, userId, guess);
  } finally {
    await unlock(day, userId);
  }
});

const handleGuess = async (
  c: Context,
  day: DayKey,
  userId: string,
  guess: Guess
) => {
  const puzzle = await getPuzzleForDay(day);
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
    place: placeFeedback(
      guess.location,
      guess.country,
      puzzle.location,
      puzzle.country
    ),
  };
  const next = [...tries, result];
  await savePlayerTries(day, userId, next);
  if (next.length === 1) await recordFirstGuess(day, guess, userId);

  let summary: DaySummary | null = null;
  if (isFinished(next)) {
    const { total } = scoreDay(next);
    const username = (await reddit.getCurrentUsername()) ?? userId;
    const { firstTime, stats } = await completeDay(day, userId, total);
    if (firstTime) {
      await Promise.all([
        awardStamps(day, userId, next, puzzle.country, stats.streak),
        submitScore(day, username, total, next.length),
        recordFinish(day, total),
        updateFlair(username, stats),
      ]);
    }
    await trackGuess(day, userId, result.tryNumber, {
      finished: true,
      solved: isSolved(next),
      score: total,
    });
    summary = await buildSummary(day, puzzle, next, userId);
  } else {
    await trackGuess(day, userId, result.tryNumber, { finished: false });
  }

  return c.json<GuessResponse>({
    type: 'guess',
    result,
    tries: next,
    triesLeft: MAX_TRIES - next.length,
    summary,
  });
};

api.post(path(ROUTES.share), async (c) => {
  const { postId, userId } = context;
  if (!postId || !userId) return fail(c, 'Log in to share', 401);
  const day = await getDayForPost(postId);
  const tries = await getPlayerTries(day, userId);
  if (!isFinished(tries)) return fail(c, 'Finish the puzzle first');

  // One share per player per day: a second tap returns the first comment instead of posting again.
  const shareKey = keys.playerShare(day, userId);
  if ((await redis.incrBy(shareKey, 1)) > 1) {
    return c.json<ShareResponse>({
      type: 'share',
      commentUrl: (await redis.get(`${shareKey}:url`)) ?? null,
    });
  }
  const username = (await reddit.getCurrentUsername()) ?? 'someone';
  try {
    const commentUrl = await shareResult(
      day,
      username,
      tries.length,
      isSolved(tries),
      scoreDay(tries).total,
      shareGrid(tries)
    );
    if (commentUrl) await redis.set(`${shareKey}:url`, commentUrl);
    return c.json<ShareResponse>({ type: 'share', commentUrl });
  } catch (err) {
    await redis.del(shareKey); // let them try again
    console.error('share failed', err);
    return fail(c, 'Could not share right now', 500);
  }
});

// Join the subreddit, so tomorrow's photo shows up in the player's feed.
api.post(path(ROUTES.subscribe), async (c) => {
  const { userId } = context;
  if (!userId) return fail(c, 'Log in to join', 401);
  try {
    await reddit.subscribeToCurrentSubreddit(); // a no-op if already subscribed
    await redis.set(keys.playerJoined(userId), '1');
    return c.json<SubscribeResponse>({ type: 'subscribe', joined: true });
  } catch (err) {
    console.error('subscribe failed', err);
    return fail(c, 'Could not join right now', 500);
  }
});

api.get(path(ROUTES.leaderboard), async (c) => {
  const { postId } = context;
  if (!postId) return fail(c, 'postId missing');
  const day = await getDayForPost(postId);
  const username = await reddit.getCurrentUsername();
  const [entries, me] = await Promise.all([
    getTop(day),
    username ? getRank(day, username) : null,
  ]);
  return c.json<LeaderboardResponse>({
    type: 'leaderboard',
    dayKey: day,
    entries,
    me,
  });
});

/** Past days only (never today's answer). Newest first. */
api.get(path(ROUTES.archive), async (c) => {
  const today = todayKey();
  const days = (
    await redis.zRange(keys.archiveDays(), 0, 59, { by: 'rank', reverse: true })
  )
    .map((d) => d.member)
    .filter((d) => d < today);

  const entries = await Promise.all(
    days.map(async (day): Promise<ArchiveEntry | null> => {
      const [puzzle, totals] = await Promise.all([
        peekPuzzle(day),
        getCrowdTotals(day),
      ]);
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
  return c.json<ArchiveResponse>({
    type: 'archive',
    entries: entries.filter((e): e is ArchiveEntry => e !== null),
  });
});

/**
 * Devvit Journeys App.Ready. The client calls `telemetry.appReady()` from
 * '@devvit/analytics/client/reddit' once the game is interactive; it posts here.
 * (The package's own router is Express-only, and this server uses Hono.)
 */
api.post('/telemetry/journey/app-ready', async (c) => {
  const res = await appReady();
  return c.json(res ?? { receipt: { status: 'JOURNEY_RECEIPT_UNSPECIFIED' } });
});
