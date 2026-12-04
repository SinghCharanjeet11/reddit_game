/**
 * In-memory fake server for local UI work (npm run dev:client).
 * Mirrors src/server/routes/api.ts closely enough to build every screen
 * without logging into Reddit. Fake crowds are generated per word so the
 * reveal animation has something pretty to show.
 *
 * Only ever loaded when VITE_MOCK=true. Never shipped as real data.
 */
import type {
  BonusResponse,
  CrowdStats,
  DictionaryResponse,
  FinishResponse,
  InitResponse,
  LeaderboardResponse,
  PickResponse,
  PlayerResult,
  ShareResponse,
  SuggestResponse,
} from '../../shared/api';
import {
  HUE_BUCKETS,
  type Oklch,
  addToSum,
  distance,
  emptySum,
  hueBucket,
  meanOf,
  sanitize,
  scoreFromDistance,
} from '../../shared/color';
import { WORDS_PER_DAY, puzzleNumber, todayKey } from '../../shared/game';

const WORDS = ['Monday', 'Nostalgia', 'Lo-fi', "Grandma's couch", 'Victory'];
const LATENCY_MS = 250;

/** Deterministic pseudo-random so the fake crowd looks the same every reload. */
const rng = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};

const fakeCrowd = (index: number): Oklch[] => {
  const rand = rng(index * 7919 + 17);
  const centerHue = rand() * 360;
  return Array.from({ length: 40 + Math.floor(rand() * 80) }, () => ({
    l: 0.45 + rand() * 0.35,
    c: 0.08 + rand() * 0.15,
    h: (centerHue + (rand() - 0.5) * 120 + 360) % 360,
  }));
};

const crowds: Oklch[][] = WORDS.map((_, i) => fakeCrowd(i));
const results: PlayerResult[] = [];

const statsFor = (picks: Oklch[]): CrowdStats => {
  const hueHistogram = Array.from({ length: HUE_BUCKETS }, () => 0);
  let sum = emptySum();
  for (const p of picks) {
    sum = addToSum(sum, p);
    hueHistogram[hueBucket(p.h)]! += 1;
  }
  return { count: picks.length, mean: meanOf(sum), hueHistogram, sample: picks.slice(0, 60) };
};

const routes: Record<string, (body: unknown) => unknown> = {
  'GET /api/init': (): InitResponse => ({
    type: 'init',
    postId: 't3_mock',
    dayKey: todayKey(),
    puzzleNumber: puzzleNumber(todayKey()),
    username: 'mock_player',
    words: WORDS.map((word, index) => ({ index, word })),
    results: results.length ? [...results] : null,
    stats: { streak: 3, bestStreak: 7, gamesPlayed: 12, averageScore: 64 },
    bonus: { dayKey: 'yesterday', color: { l: 0.6, c: 0.14, h: 40 }, options: ['Autumn', 'Rust', 'Tuesday', 'Pumpkin'] },
  }),

  'POST /api/pick': (body): PickResponse => {
    const { index, color } = body as { index: number; color: unknown };
    const c = sanitize(color) ?? { l: 0.5, c: 0, h: 0 };
    const crowd = crowds[index] ?? [];
    const before = statsFor(crowd).mean;
    const result = { index, color: c, score: before ? scoreFromDistance(distance(c, before)) : 100 };
    crowd.push(c);
    results.push(result);
    return { type: 'pick', result, crowd: statsFor(crowd) };
  },

  'POST /api/finish': (): FinishResponse => ({
    type: 'finish',
    totalScore: results.reduce((s, r) => s + r.score, 0),
    results: [...results],
    crowdMeans: crowds.map((c) => statsFor(c).mean),
    stats: { streak: 4, bestStreak: 7, gamesPlayed: 13, averageScore: 66 },
    rank: 42,
  }),

  'POST /api/share': (): ShareResponse => ({ type: 'share', commentUrl: null }),

  'GET /api/leaderboard': (): LeaderboardResponse => ({
    type: 'leaderboard',
    dayKey: todayKey(),
    entries: ['hue_master', 'greyday', 'chromakey', 'paletteprince', 'mock_player'].map((u, i) => ({
      rank: i + 1,
      username: u,
      score: 480 - i * 35,
    })),
    me: { rank: 5, username: 'mock_player', score: 340 },
  }),

  'POST /api/bonus': (body): BonusResponse => {
    const { guess } = body as { guess: string };
    return { type: 'bonus', correct: guess === 'Rust', answer: 'Rust' };
  },

  'GET /api/dictionary': (): DictionaryResponse => ({
    type: 'dictionary',
    entries: ['Jealousy', 'Hope', 'Jazz', 'Library', 'Thunder', 'Cinnamon'].map((word, i) => ({
      word,
      dayKey: `2026-12-0${(i % 4) + 1}`,
      color: { l: 0.55 + (i % 3) * 0.1, c: 0.13, h: (i * 61) % 360 },
      count: 100 + i * 23,
    })),
  }),

  'POST /api/suggest': (): SuggestResponse => ({ type: 'suggest', accepted: true, message: 'Thanks! (mock)' }),
};

export const mockServer = {
  async handle<T>(method: 'GET' | 'POST', url: string, body?: unknown): Promise<T> {
    await new Promise((r) => setTimeout(r, LATENCY_MS));
    const handler = routes[`${method} ${url}`];
    if (!handler) throw new Error(`mock: no route for ${method} ${url}`);
    if (method === 'POST' && url === '/api/finish' && results.length < WORDS_PER_DAY) {
      throw new Error('mock: puzzle not finished');
    }
    return handler(body) as T;
  },
};
