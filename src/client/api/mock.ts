/**
 * In-memory fake server for local UI work (npm run dev:client).
 * Mirrors src/server/routes/api.ts closely enough to build every screen
 * without logging into Reddit. Uses the real feedback/scoring maths from
 * src/shared/geo.ts, so what you see here is what players will get.
 *
 * Only ever loaded when VITE_MOCK=true. Never shipped as real data.
 * When the server changes a response shape, update this file to match.
 */
import type {
  PlayerStats,
  ArchiveResponse,
  CrowdStats,
  DaySummary,
  GuessResponse,
  InitResponse,
  LatLng,
  LeaderboardResponse,
  PuzzleAnswer,
  ShareResponse,
  SubscribeResponse,
  TryResult,
} from '../../shared/api';
import { isFinished, isSolved, placeFeedback, sanitizeGuess, scoreDay, shareGrid, yearFeedback } from '../../shared/geo';
import { MAX_TRIES, YEAR_BUCKET, YEAR_MAX, YEAR_MIN, addDays, puzzleNumber, todayKey } from '../../shared/game';
import { PHOTO_BANK } from '../../shared/photos';
import { stampsForDay, type StampId } from '../../shared/stamps';

const LATENCY_MS = 250;

/** A drawn stand-in for a real photo, so nobody needs the photo files to work on the UI. */
const SAMPLE_PHOTO = `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 520">
<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfc8b8"/><stop offset="1" stop-color="#ece6d6"/></linearGradient></defs>
<rect width="800" height="520" fill="url(#s)"/>
<path d="M0 360 Q200 330 400 350 T800 345 V520 H0Z" fill="#b9ad92"/>
<path d="M0 400 Q260 380 520 405 T800 398 V520 H0Z" fill="#a39678"/>
<g fill="#4a4436"><rect x="250" y="250" width="300" height="8" rx="3"/><rect x="250" y="275" width="300" height="8" rx="3"/>
<rect x="380" y="255" width="40" height="24"/><rect x="540" y="240" width="40" height="50" rx="4"/><rect x="235" y="255" width="12" height="24"/></g>
<g stroke="#4a4436" stroke-width="3"><line x1="300" y1="258" x2="300" y2="275"/><line x1="500" y1="258" x2="500" y2="275"/></g>
<g fill="#3c372c"><circle cx="180" cy="372" r="9"/><rect x="174" y="380" width="12" height="34"/></g>
<text x="24" y="500" font-family="sans-serif" font-size="20" fill="#5a5243">SAMPLE PHOTO · mock data</text></svg>`)}`;

/** Real photos from public/photos (served by the mock dev server). Add `?sample` to the URL for the drawn stand-in. */
const USE_SAMPLE = typeof location !== 'undefined' && new URLSearchParams(location.search).has('sample');
const NEW_PLAYER = typeof location !== 'undefined' && new URLSearchParams(location.search).has('new');
/**
 * Same daily order as the real server (src/server/core/puzzles.ts → fromBank): photo N of the
 * bank on puzzle day N. The real game also lets moderators queue photos first; the mock doesn't.
 * This file is only loaded by `npm run dev:client`, so the answers never reach the Reddit build.
 */
const bankFor = (day: string) => PHOTO_BANK[(Math.max(1, puzzleNumber(day)) - 1) % PHOTO_BANK.length]!;
const toAnswer = (p: (typeof PHOTO_BANK)[number]): PuzzleAnswer => ({
  year: p.year,
  location: p.location,
  place: p.place,
  country: p.country,
  title: p.title,
  credit: p.credit,
  sourceUrl: p.sourceUrl,
});
const TODAY = bankFor(todayKey());
const TODAY_PHOTO = USE_SAMPLE ? SAMPLE_PHOTO : TODAY.image;
const ANSWER: PuzzleAnswer = toAnswer(TODAY);

/** The album: every earlier day since launch, newest first (up to 4). */
const PAST: { image: string; answer: PuzzleAnswer; day: string }[] = Array.from(
  { length: Math.min(4, Math.max(0, puzzleNumber(todayKey()) - 1)) },
  (_, i) => {
    const day = addDays(todayKey(), -(i + 1));
    const p = bankFor(day);
    return { image: p.image, answer: toAnswer(p), day };
  }
);

/** Deterministic pseudo-random so the fake crowd looks the same every reload. */
const rng = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};

const rand = rng(42);
const fakePins: LatLng[] = Array.from({ length: 120 }, (_, i) => {
  // most people guess Europe or the US east coast, a few anywhere
  const centre = i % 3 === 0 ? { lat: 48, lng: 5 } : i % 5 === 0 ? { lat: 0, lng: 0 } : { lat: 38, lng: -80 };
  const spread = i % 5 === 0 ? 70 : 12;
  return { lat: centre.lat + (rand() - 0.5) * spread, lng: centre.lng + (rand() - 0.5) * spread * 2 };
});
const fakeYears = Array.from({ length: Math.floor((YEAR_MAX - YEAR_MIN) / YEAR_BUCKET) + 1 }, (_, i) =>
  Math.round(40 * Math.exp(-(((i - 6) / 2.5) ** 2)) + rand() * 4)
);

/** `?done` opens on a finished day (3 tries), to preview the results screen and the feed card. */
const DONE = typeof location !== 'undefined' && new URLSearchParams(location.search).has('done');
const sampleTry = (n: number, year: number, location: { lat: number; lng: number }, country: string | null): TryResult => ({
  tryNumber: n,
  guess: { year, location, country },
  year: yearFeedback(year, ANSWER.year),
  place: placeFeedback(location, country, ANSWER.location, ANSWER.country),
});
let tries: TryResult[] = DONE
  ? [
      sampleTry(1, ANSWER.year + 25, { lat: ANSWER.location.lat + 9, lng: ANSWER.location.lng - 30 }, null),
      sampleTry(2, ANSWER.year - 4, { lat: ANSWER.location.lat - 2.4, lng: ANSWER.location.lng + 1.5 }, ANSWER.country),
      sampleTry(3, ANSWER.year, ANSWER.location, ANSWER.country),
    ]
  : [];
let joined = false;

/**
 * One fake field of players who already finished today. The player's real score is ranked
 * against it, so the rank, "beat %" and the leaderboard always agree (like the real server).
 * Ties go to whoever finished first, i.e. the fake players.
 */
const RIVALS = [
  { username: 'timewarp', score: 238 },
  { username: 'old_maps', score: 219 },
  { username: 'sepia_steve', score: 200 },
  { username: 'pinpoint', score: 181 },
  { username: 'atlas_amy', score: 176 },
];
const scoreRand = rng(7);
const FIELD: number[] = [
  ...RIVALS.map((r) => r.score),
  ...Array.from({ length: 1283 - RIVALS.length }, () => Math.round(Math.min(170, 30 + scoreRand() * 120 + scoreRand() * 25))),
];
const ME = 'mock_player';

/** Where the player stands once finished: rank among everyone, and the share of players beaten. */
const standing = () => {
  if (!isFinished(tries)) return null;
  const mine = scoreDay(tries).total;
  const rank = 1 + FIELD.filter((s) => s >= mine).length;
  const total = FIELD.length + 1;
  return { rank, score: mine, percentile: Math.round((100 * (total - rank)) / (total - 1)), total };
};

const crowd = (): CrowdStats => {
  const me = standing();
  return {
    players: me?.total ?? FIELD.length,
    pins: fakePins,
    yearHistogram: fakeYears,
    averageScore: Math.round(FIELD.reduce((a, b) => a + b, 0) / FIELD.length),
    percentile: me?.percentile ?? null,
  };
};

/** A returning player on a 3-day streak with two stamps (`?new`: nothing yet). Finishing today moves it on. */
const BEFORE = NEW_PLAYER
  ? { stamps: [] as StampId[], countries: 0, streak: 0, bestStreak: 0, gamesPlayed: 0, totalScore: 0 }
  : { stamps: ['first-print', 'spot-on'] as StampId[], countries: 3, streak: 3, bestStreak: 7, gamesPlayed: 12, totalScore: 1536 };

const playerStats = (): PlayerStats => {
  const day = todayKey();
  const earlier = (n: number) => addDays(day, -n);
  const held = BEFORE.stamps.map((id, i) => ({ id, day: earlier(9 - i * 4) }));
  const week = [false, false, false, false, false, false, false].map((_, i) => !NEW_PLAYER && i >= 3 && i <= 5);
  if (!isFinished(tries)) {
    return {
      streak: BEFORE.streak,
      bestStreak: BEFORE.bestStreak,
      gamesPlayed: BEFORE.gamesPlayed,
      averageScore: BEFORE.gamesPlayed ? Math.round(BEFORE.totalScore / BEFORE.gamesPlayed) : 0,
      week,
      stamps: held,
      countries: BEFORE.countries,
    };
  }
  const streak = BEFORE.streak + 1;
  const countries = BEFORE.countries + (tries.some((t) => t.place.found) ? 1 : 0);
  const fresh = stampsForDay(tries, countries, streak).filter((id) => !BEFORE.stamps.includes(id));
  const gamesPlayed = BEFORE.gamesPlayed + 1;
  return {
    streak,
    bestStreak: Math.max(streak, BEFORE.bestStreak),
    gamesPlayed,
    averageScore: Math.round((BEFORE.totalScore + scoreDay(tries).total) / gamesPlayed),
    week: week.map((v, i) => v || i === 6),
    stamps: [...held, ...fresh.map((id) => ({ id, day }))],
    countries,
  };
};

const summary = (): DaySummary => {
  const stats = playerStats();
  return {
    answer: ANSWER,
    score: scoreDay(tries),
    solved: isSolved(tries),
    stats,
    rank: standing()?.rank ?? null,
    crowd: crowd(),
    grid: shareGrid(tries),
    newStamps: stats.stamps.filter((s) => s.day === todayKey()).map((s) => s.id),
  };
};

const routes: Record<string, (body: unknown) => unknown> = {
  'GET /api/init': (): InitResponse => ({
    type: 'init',
    postId: 't3_mock',
    dayKey: todayKey(),
    puzzleNumber: puzzleNumber(todayKey()),
    username: ME,
    puzzle: { image: TODAY_PHOTO, focus: USE_SAMPLE ? { x: 0.5, y: 0.52 } : TODAY.focus, teaser: USE_SAMPLE ? null : TODAY.teaser },
    tries: [...tries],
    summary: isFinished(tries) ? summary() : null,
    // `?new` plays as a first-time player (shows the hints)
    stats: playerStats(),
    playersToday: 1284,
    joined,
  }),

  'POST /api/guess': (body): GuessResponse => {
    const guess = sanitizeGuess(body);
    if (!guess) throw new Error('mock: invalid guess');
    if (!isFinished(tries)) {
      tries.push({
        tryNumber: tries.length + 1,
        guess,
        year: yearFeedback(guess.year, ANSWER.year),
        place: placeFeedback(guess.location, guess.country, ANSWER.location, ANSWER.country),
      });
    }
    return {
      type: 'guess',
      result: tries[tries.length - 1]!,
      tries: [...tries],
      triesLeft: MAX_TRIES - tries.length,
      summary: isFinished(tries) ? summary() : null,
    };
  },

  'POST /api/share': (): ShareResponse => ({ type: 'share', commentUrl: null }),

  'POST /api/subscribe': (): SubscribeResponse => {
    joined = true;
    return { type: 'subscribe', joined: true };
  },

  'GET /api/leaderboard': (): LeaderboardResponse => {
    const me = standing();
    const board = [...RIVALS];
    if (me) board.splice(me.rank - 1, 0, { username: ME, score: me.score }); // a no-op past the top 5
    return {
      type: 'leaderboard',
      dayKey: todayKey(),
      entries: board.slice(0, 5).map((e, i) => ({ rank: i + 1, ...e })),
      me: me ? { rank: me.rank, username: ME, score: me.score } : null,
    };
  },

  'GET /api/archive': (): ArchiveResponse => ({
    type: 'archive',
    // `?empty` shows the empty album
    entries: (typeof location !== 'undefined' && new URLSearchParams(location.search).has('empty') ? [] : PAST).map((p, i) => ({
      dayKey: p.day,
      puzzleNumber: puzzleNumber(p.day),
      image: p.image,
      answer: p.answer,
      players: 900 + i * 37,
      averageScore: 110 + i * 6,
    })),
  }),
};

export const mockServer = {
  async handle<T>(method: 'GET' | 'POST', url: string, body?: unknown): Promise<T> {
    await new Promise((r) => setTimeout(r, LATENCY_MS));
    const handler = routes[`${method} ${url}`];
    if (!handler) throw new Error(`mock: no route for ${method} ${url}`);
    return handler(body) as T;
  },
  /** Dev helper: start the day again (call from the browser console via window.__resetMock). */
  reset() {
    tries = [];
  },
};

if (typeof window !== 'undefined') (window as unknown as { __resetMock: () => void }).__resetMock = () => mockServer.reset();
