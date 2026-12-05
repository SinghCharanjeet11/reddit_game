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
  ArchiveResponse,
  CrowdStats,
  DaySummary,
  GuessResponse,
  InitResponse,
  LatLng,
  LeaderboardResponse,
  PuzzleAnswer,
  ShareResponse,
  TryResult,
} from '../../shared/api';
import { isFinished, isSolved, placeFeedback, sanitizeGuess, scoreDay, shareGrid, yearFeedback } from '../../shared/geo';
import { MAX_TRIES, YEAR_BUCKET, YEAR_MAX, YEAR_MIN, addDays, puzzleNumber, todayKey } from '../../shared/game';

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
const TODAY_PHOTO = USE_SAMPLE ? SAMPLE_PHOTO : 'photos/wright-first-flight.webp';

const ANSWER: PuzzleAnswer = {
  year: 1903,
  location: { lat: 36.014, lng: -75.668 },
  place: 'Kill Devil Hills, near Kitty Hawk, North Carolina',
  country: 'US',
  title: 'The first powered, controlled aeroplane flight',
  credit: 'John T. Daniels · Wikimedia Commons · public domain',
  sourceUrl: 'https://commons.wikimedia.org/wiki/File:Wright_First_Flight_1903Dec17_(full_restore_115).jpg',
};

const PAST: { image: string; answer: PuzzleAnswer }[] = [
  {
    image: 'photos/stockholm-gamla-stan.webp',
    answer: {
      year: 1900,
      location: { lat: 59.3247, lng: 18.0692 },
      place: 'Stora Nygatan 21, Gamla stan, Stockholm',
      country: 'SE',
      title: "A corner house in Stockholm's old town",
      credit: 'Larssons Ateljé · Wikimedia Commons · public domain',
      sourceUrl: 'https://commons.wikimedia.org/wiki/File:Stora_Nygatan_21,_1900.jpg',
    },
  },
  {
    image: 'photos/sydney-bridge-opening.webp',
    answer: {
      year: 1932,
      location: { lat: -33.8523, lng: 151.2108 },
      place: 'Sydney Harbour Bridge',
      country: 'AU',
      title: 'Crowds walk across the Sydney Harbour Bridge on opening day',
      credit: 'Hall and Co. · Wikimedia Commons · public domain',
      sourceUrl: 'https://commons.wikimedia.org/wiki/File:Sydney_Harbour_Bridge_opening_1932_slnsw.jpg',
    },
  },
  {
    image: 'photos/bombay-victoria-terminus.webp',
    answer: {
      year: 1903,
      location: { lat: 18.9398, lng: 72.8355 },
      place: 'Victoria Terminus, Bombay (Mumbai)',
      country: 'IN',
      title: 'The town hall and Victoria Terminus railway station',
      credit: 'Kurt Boeck · Wikimedia Commons · public domain',
      sourceUrl: 'https://commons.wikimedia.org/wiki/File:Kurt_boeck_indien_nepal_116.jpg',
    },
  },
  {
    image: 'photos/eiffel-construction.webp',
    answer: {
      year: 1888,
      location: { lat: 48.8584, lng: 2.2945 },
      place: 'Champ de Mars, Paris',
      country: 'FR',
      title: 'The Eiffel Tower under construction',
      credit: 'Louis-Emile Durandelle · Wikimedia Commons · public domain',
      sourceUrl:
        'https://commons.wikimedia.org/wiki/File:Louis-Emile_Durandelle,_The_Eiffel_Tower_-_State_of_the_Construction,_1888.jpg',
    },
  },
];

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

let tries: TryResult[] = [];

const crowd = (): CrowdStats => ({ players: 1284, pins: fakePins, yearHistogram: fakeYears, averageScore: 117, percentile: 72 });

const summary = (): DaySummary => ({
  answer: ANSWER,
  score: scoreDay(tries),
  solved: isSolved(tries),
  stats: { streak: 4, bestStreak: 7, gamesPlayed: 13, averageScore: 131 },
  rank: 42,
  crowd: crowd(),
  grid: shareGrid(tries),
});

const routes: Record<string, (body: unknown) => unknown> = {
  'GET /api/init': (): InitResponse => ({
    type: 'init',
    postId: 't3_mock',
    dayKey: todayKey(),
    puzzleNumber: puzzleNumber(todayKey()),
    username: 'mock_player',
    puzzle: { image: TODAY_PHOTO, focus: USE_SAMPLE ? { x: 0.5, y: 0.52 } : { x: 0.75, y: 0.45 }, teaser: null },
    tries: [...tries],
    summary: isFinished(tries) ? summary() : null,
    // `?new` plays as a first-time player (shows onboarding)
    stats: NEW_PLAYER
      ? { streak: 0, bestStreak: 0, gamesPlayed: 0, averageScore: 0 }
      : { streak: 3, bestStreak: 7, gamesPlayed: 12, averageScore: 128 },
    playersToday: 1284,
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

  'GET /api/leaderboard': (): LeaderboardResponse => ({
    type: 'leaderboard',
    dayKey: todayKey(),
    entries: ['timewarp', 'old_maps', 'sepia_steve', 'pinpoint', 'mock_player'].map((u, i) => ({
      rank: i + 1,
      username: u,
      score: 238 - i * 19,
    })),
    me: { rank: 5, username: 'mock_player', score: 162 },
  }),

  'GET /api/archive': (): ArchiveResponse => ({
    type: 'archive',
    // `?empty` shows the empty album
    entries: (typeof location !== 'undefined' && new URLSearchParams(location.search).has('empty') ? [] : PAST).map((p, i) => ({
      dayKey: addDays(todayKey(), -(i + 1)),
      puzzleNumber: PAST.length - i,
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
