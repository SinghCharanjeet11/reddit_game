/**
 * ─────────────────────────────────────────────────────────────────────────
 *  API CONTRACT — shared by client and server.
 *
 *  This file is the "handshake" between the two halves of the team.
 *  - Server (src/server) must return exactly these shapes.
 *  - Client (src/client) and the mock server (src/client/api/mock.ts)
 *    rely on exactly these shapes.
 *
 *  Rule: change this file only after both of you agree, in its own commit
 *  ("contract: ..."), so nobody is surprised by a broken build.
 * ─────────────────────────────────────────────────────────────────────────
 */

import type { ScoreBreakdown } from './geo';
import type { StampId } from './stamps';

/** `YYYY-MM-DD` in UTC. One photo per day. */
export type DayKey = string;

export type ErrorResponse = {
  status: 'error';
  message: string;
};

export type LatLng = { lat: number; lng: number };

/** One try: a year and a pin. `country` is the ISO 3166-1 alpha-2 code of the tapped country, if the map knows it. */
export type Guess = {
  year: number;
  location: LatLng;
  country: string | null;
};

/** How close a guess was. Drives colours: cold 🟥 · cool 🟧 · warm 🟨 · hot 🟩 · exact ✅ */
export type Heat = 'cold' | 'cool' | 'warm' | 'hot' | 'exact';

export type Compass = 'N' | 'NE' | 'E' | 'SE' | 'S' | 'SW' | 'W' | 'NW';

export type YearFeedback = {
  /** 'older' = the photo is older than your guess (go earlier); 'younger' = go later. */
  direction: 'older' | 'younger' | 'exact';
  /** Years off. */
  diff: number;
  heat: Heat;
};

export type PlaceFeedback = {
  distanceKm: number;
  /** Which way the real place is from your pin; null once found. */
  compass: Compass | null;
  heat: Heat;
  /** True when you tapped the right country (even if the pin is far). */
  sameCountry: boolean;
  found: boolean;
};

export type TryResult = {
  /** 1-based. */
  tryNumber: number;
  guess: Guess;
  year: YearFeedback;
  place: PlaceFeedback;
};

/** What the player sees while playing – never contains the answer. */
export type PuzzlePrompt = {
  /** Image path or URL, relative to the client (e.g. "photos/2026-12-09.jpg"). */
  image: string;
  /** Where the crop-reveal zooms in, as fractions of the image (0..1). Pick a real clue. */
  focus: { x: number; y: number };
  /** Optional nudge shown from the start, e.g. "A big day for this city". Keep it vague. */
  teaser: string | null;
};

/** Sent only once the day is over for this player. */
export type PuzzleAnswer = {
  year: number;
  location: LatLng;
  /** Human-readable place, e.g. "Kitty Hawk, North Carolina". */
  place: string;
  /** ISO 3166-1 alpha-2, e.g. "US". */
  country: string;
  /** What the photo shows, e.g. "The first powered flight". */
  title: string;
  /** Photographer / archive credit line. Required: we only use public-domain or openly licensed photos. */
  credit: string;
  /** Link to the source page (archive record). */
  sourceUrl: string;
};

export type PlayerStats = {
  streak: number;
  bestStreak: number;
  gamesPlayed: number;
  /** Average daily total. */
  averageScore: number;
  /** Which of the last 7 days (oldest first, ending today) had a finished photo. */
  week: boolean[];
  /** Passport stamps earned, with the day each was earned. */
  stamps: { id: StampId; day: DayKey }[];
  /** Different countries the player has found (for the Globetrotter stamp). */
  countries: number;
};

/** End-of-day crowd view: where and when everybody guessed on their FIRST try. */
export type CrowdStats = {
  players: number;
  /** Sample of first-try pins for the heat map. */
  pins: LatLng[];
  /** First-try years bucketed by YEAR_BUCKET from YEAR_MIN. */
  yearHistogram: number[];
  /** Average daily total of everyone who finished. */
  averageScore: number;
  /** 0..100: share of finished players you beat (null until you finish). */
  percentile: number | null;
};

export type LeaderboardEntry = {
  rank: number;
  username: string;
  score: number;
};

export type DaySummary = {
  answer: PuzzleAnswer;
  score: ScoreBreakdown;
  solved: boolean;
  stats: PlayerStats;
  rank: number | null;
  crowd: CrowdStats;
  /** Spoiler-free emoji grid, ready to paste. */
  grid: string;
  /** Stamps earned by finishing this day (empty most days). */
  newStamps: StampId[];
};

// ── GET /api/init ──────────────────────────────────────────────────────────
export type InitResponse = {
  type: 'init';
  postId: string;
  dayKey: DayKey;
  /** Puzzle number shown in the UI, e.g. "When & Where #12". */
  puzzleNumber: number;
  username: string | null;
  puzzle: PuzzlePrompt;
  /** Tries already made today (lets a player resume). */
  tries: TryResult[];
  /** Present when the player already finished today. */
  summary: DaySummary | null;
  stats: PlayerStats;
  /** How many people have played today (for the splash). */
  playersToday: number;
  /** True once the player tapped "Join" (we can't read Reddit's own subscription list as the user). */
  joined: boolean;
};

// ── POST /api/guess ────────────────────────────────────────────────────────
export type GuessRequest = Guess;

export type GuessResponse = {
  type: 'guess';
  result: TryResult;
  tries: TryResult[];
  triesLeft: number;
  /** Present once this guess ends the day (solved or out of tries). */
  summary: DaySummary | null;
};

// ── POST /api/share ────────────────────────────────────────────────────────
/** Posts the player's emoji grid as a reply under the app's pinned comment. */
export type ShareResponse = { type: 'share'; commentUrl: string | null };

// ── POST /api/subscribe ────────────────────────────────────────────────────
/** Subscribes the player to the subreddit (runs as the user, on an explicit tap only). */
export type SubscribeResponse = { type: 'subscribe'; joined: true };

// ── GET /api/leaderboard ───────────────────────────────────────────────────
export type LeaderboardResponse = {
  type: 'leaderboard';
  dayKey: DayKey;
  entries: LeaderboardEntry[];
  me: LeaderboardEntry | null;
};

// ── GET /api/archive ───────────────────────────────────────────────────────
/** The photo album: every PAST day, with its answer and how the crowd did. */
export type ArchiveEntry = {
  dayKey: DayKey;
  puzzleNumber: number;
  image: string;
  answer: PuzzleAnswer;
  players: number;
  averageScore: number;
};

export type ArchiveResponse = {
  type: 'archive';
  entries: ArchiveEntry[];
};

/** Every endpoint path in one place, so client and server never drift. */
export const ROUTES = {
  init: '/api/init',
  guess: '/api/guess',
  share: '/api/share',
  subscribe: '/api/subscribe',
  leaderboard: '/api/leaderboard',
  archive: '/api/archive',
} as const;
