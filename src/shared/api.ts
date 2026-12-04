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

import type { Oklch } from './color';

/** `YYYY-MM-DD` in UTC. One puzzle per day. */
export type DayKey = string;

export type ErrorResponse = {
  status: 'error';
  message: string;
};

/** One word in today's set, as the client sees it before playing. */
export type PromptWord = {
  index: number;
  word: string;
};

/** Crowd statistics for a single word. */
export type CrowdStats = {
  /** Number of players who have answered this word. */
  count: number;
  /** Average colour of every pick (perceptual mean, OKLab space). */
  mean: Oklch | null;
  /**
   * Coarse heat-map of picks: hue bucket (0..HUE_BUCKETS-1) → count.
   * Lets the client draw "where the crowd landed" without shipping every pick.
   */
  hueHistogram: number[];
  /** A small random sample of individual picks for the glowing "cloud" reveal. */
  sample: Oklch[];
};

export type PlayerPick = {
  index: number;
  color: Oklch;
};

export type PlayerResult = {
  index: number;
  color: Oklch;
  /** 0..100 – closeness to the crowd at the time of answering. */
  score: number;
};

export type PlayerStats = {
  streak: number;
  bestStreak: number;
  gamesPlayed: number;
  /** Average daily score, 0..100. */
  averageScore: number;
};

export type LeaderboardEntry = {
  rank: number;
  username: string;
  score: number;
};

/** Bonus round: guess which word yesterday's crowd colour belongs to. */
export type BonusRound = {
  dayKey: DayKey;
  color: Oklch;
  options: string[];
};

// ── GET /api/init ──────────────────────────────────────────────────────────
export type InitResponse = {
  type: 'init';
  postId: string;
  dayKey: DayKey;
  /** Puzzle number shown in the UI, e.g. "Hue Knew? #12". */
  puzzleNumber: number;
  username: string | null;
  words: PromptWord[];
  /** Present when the player already finished today's puzzle. */
  results: PlayerResult[] | null;
  stats: PlayerStats;
  bonus: BonusRound | null;
};

// ── POST /api/pick ─────────────────────────────────────────────────────────
export type PickRequest = PlayerPick;

export type PickResponse = {
  type: 'pick';
  result: PlayerResult;
  crowd: CrowdStats;
};

// ── POST /api/finish ───────────────────────────────────────────────────────
/** Called after the last word: stores the daily total, updates streak + leaderboard. */
export type FinishResponse = {
  type: 'finish';
  totalScore: number;
  results: PlayerResult[];
  crowdMeans: (Oklch | null)[];
  stats: PlayerStats;
  rank: number | null;
};

// ── POST /api/bonus ────────────────────────────────────────────────────────
export type BonusRequest = { dayKey: DayKey; guess: string };
export type BonusResponse = { type: 'bonus'; correct: boolean; answer: string };

// ── POST /api/share ────────────────────────────────────────────────────────
/** Posts the player's result as a reply under the app's pinned comment. */
export type ShareResponse = { type: 'share'; commentUrl: string | null };

// ── GET /api/leaderboard ───────────────────────────────────────────────────
export type LeaderboardResponse = {
  type: 'leaderboard';
  dayKey: DayKey;
  entries: LeaderboardEntry[];
  me: LeaderboardEntry | null;
};

// ── GET /api/dictionary ────────────────────────────────────────────────────
/** The Community Colour Dictionary: every past word and the colour the crowd gave it. */
export type DictionaryEntry = {
  word: string;
  dayKey: DayKey;
  color: Oklch;
  count: number;
};

export type DictionaryResponse = {
  type: 'dictionary';
  entries: DictionaryEntry[];
};

// ── POST /api/suggest ──────────────────────────────────────────────────────
export type SuggestRequest = { word: string };
export type SuggestResponse = { type: 'suggest'; accepted: boolean; message: string };

/** Every endpoint path in one place, so client and server never drift. */
export const ROUTES = {
  init: '/api/init',
  pick: '/api/pick',
  finish: '/api/finish',
  bonus: '/api/bonus',
  share: '/api/share',
  leaderboard: '/api/leaderboard',
  dictionary: '/api/dictionary',
  suggest: '/api/suggest',
} as const;
