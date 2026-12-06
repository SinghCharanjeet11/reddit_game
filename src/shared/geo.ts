/**
 * Time + place maths shared by client and server: feedback for a guess and
 * scoring. Pure functions only: no DOM, no Redis, easy to unit test.
 *
 * Runtime imports between shared files use the `.ts` extension so `node --test`
 * can run them directly (tsconfig: rewriteRelativeImportExtensions).
 */
import type { Compass, Guess, Heat, LatLng, PlaceFeedback, TryResult, YearFeedback } from './api';
import { BONUS_PER_SPARE_TRY, FOUND_KM, MAX_TRIES, YEAR_MAX, YEAR_MIN } from './game.ts';

const EARTH_RADIUS_KM = 6371;
const rad = (deg: number) => (deg * Math.PI) / 180;

/** Great-circle distance in km (haversine). */
export const distanceKm = (a: LatLng, b: LatLng): number => {
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
};

/** Initial bearing from `from` towards `to`, in degrees (0 = north, 90 = east). */
export const bearingDeg = (from: LatLng, to: LatLng): number => {
  const φ1 = rad(from.lat);
  const φ2 = rad(to.lat);
  const Δλ = rad(to.lng - from.lng);
  const y = Math.sin(Δλ) * Math.cos(φ2);
  const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
};

const COMPASS: Compass[] = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
export const compassFrom = (bearing: number): Compass => COMPASS[Math.round(bearing / 45) % 8]!;

/** Arrow glyph for a compass point, for UI and share text. */
export const COMPASS_ARROW: Record<Compass, string> = {
  N: '⬆️', NE: '↗️', E: '➡️', SE: '↘️', S: '⬇️', SW: '↙️', W: '⬅️', NW: '↖️',
};

/** Year closeness bands (years off). */
export const yearHeat = (diff: number): Heat =>
  diff === 0 ? 'exact' : diff <= 2 ? 'hot' : diff <= 10 ? 'warm' : diff <= 25 ? 'cool' : 'cold';

/** Place closeness bands (km off). */
export const placeHeat = (km: number): Heat =>
  km <= FOUND_KM ? 'exact' : km <= 500 ? 'hot' : km <= 1500 ? 'warm' : km <= 3500 ? 'cool' : 'cold';

export const HEAT_EMOJI: Record<Heat, string> = {
  cold: '🟥', cool: '🟧', warm: '🟨', hot: '🟩', exact: '✅',
};

/**
 * `direction` answers "which way should I move?":
 *  'older'   → the photo is OLDER than your guess (go earlier)
 *  'younger' → the photo is YOUNGER than your guess (go later)
 */
export const yearFeedback = (guess: number, answer: number): YearFeedback => {
  const diff = Math.abs(guess - answer);
  return {
    direction: diff === 0 ? 'exact' : answer < guess ? 'older' : 'younger',
    diff,
    heat: yearHeat(diff),
  };
};

export const placeFeedback = (
  guess: LatLng,
  guessCountry: string | null,
  answer: LatLng,
  answerCountry: string
): PlaceFeedback => {
  const km = distanceKm(guess, answer);
  const found = km <= FOUND_KM;
  return {
    distanceKm: Math.round(km),
    compass: found ? null : compassFrom(bearingDeg(guess, answer)),
    heat: placeHeat(km),
    sameCountry: guessCountry !== null && guessCountry.toUpperCase() === answerCountry.toUpperCase(),
    found,
  };
};

/** 0..100 – exact year = 100, 40+ years off = 0. Eased so "close-ish" still feels rewarding. */
export const YEARS_FOR_ZERO = 40;
export const yearScore = (diff: number): number =>
  Math.round(100 * (1 - Math.min(1, diff / YEARS_FOR_ZERO)) ** 1.5);

/**
 * 0..100 by closeness: within FOUND_KM = 100, then a smooth slide to 0 at KM_FOR_ZERO.
 * Near misses still score well (500 km ≈ 88, 1000 km ≈ 73, 2000 km ≈ 47).
 */
export const KM_FOR_ZERO = 6000;
export const placeScore = (km: number): number =>
  km <= FOUND_KM ? 100 : Math.round(100 * (1 - Math.min(1, (km - FOUND_KM) / (KM_FOR_ZERO - FOUND_KM))) ** 2);

export type ScoreBreakdown = { year: number; place: number; bonus: number; total: number };

/** Daily score from all tries: best year + best place + bonus for spare tries if both found. */
export const scoreDay = (tries: TryResult[]): ScoreBreakdown => {
  const year = Math.max(0, ...tries.map((t) => yearScore(t.year.diff)));
  const place = Math.max(0, ...tries.map((t) => placeScore(t.place.distanceKm)));
  const solved = isSolved(tries);
  const bonus = solved ? (MAX_TRIES - tries.length) * BONUS_PER_SPARE_TRY : 0;
  return { year, place, bonus, total: year + place + bonus };
};

export const yearFound = (tries: TryResult[]) => tries.some((t) => t.year.diff === 0);
export const placeFound = (tries: TryResult[]) => tries.some((t) => t.place.found);
export const isSolved = (tries: TryResult[]) => yearFound(tries) && placeFound(tries);
export const isFinished = (tries: TryResult[]) => tries.length >= MAX_TRIES || isSolved(tries);

/** Spoiler-free share grid, e.g. "📅 🟥🟨🟩✅\n📍 🟥🟧🟨✅". */
export const shareGrid = (tries: TryResult[]): string =>
  `📅 ${tries.map((t) => HEAT_EMOJI[t.year.heat]).join('')}\n📍 ${tries.map((t) => HEAT_EMOJI[t.place.heat]).join('')}`;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Validate untrusted input (the server must never trust the client). */
export const sanitizeGuess = (raw: unknown): Guess | null => {
  if (typeof raw !== 'object' || raw === null) return null;
  const { year, location, country } = raw as Record<string, unknown>;
  if (typeof year !== 'number' || !Number.isFinite(year)) return null;
  if (typeof location !== 'object' || location === null) return null;
  const { lat, lng } = location as Record<string, unknown>;
  if (typeof lat !== 'number' || typeof lng !== 'number' || !Number.isFinite(lat) || !Number.isFinite(lng)) {
    return null;
  }
  const iso = typeof country === 'string' && /^[A-Za-z]{2}$/.test(country) ? country.toUpperCase() : null;
  return {
    year: clamp(Math.round(year), YEAR_MIN, YEAR_MAX),
    location: { lat: clamp(lat, -90, 90), lng: ((((lng + 180) % 360) + 360) % 360) - 180 },
    country: iso,
  };
};
