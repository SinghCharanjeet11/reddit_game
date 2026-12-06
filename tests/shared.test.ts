/**
 * Unit tests for the shared pure logic (feedback, scoring, dates).
 * Run: npm run test:unit
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { TryResult } from '../src/shared/api.ts';
import {
  bearingDeg,
  compassFrom,
  distanceKm,
  isFinished,
  isSolved,
  placeFeedback,
  placeScore,
  sanitizeGuess,
  scoreDay,
  shareGrid,
  yearFeedback,
  yearScore,
} from '../src/shared/geo.ts';
import { addDays, puzzleNumber, LAUNCH_DAY, MAX_DAILY_SCORE, MAX_TRIES, YEAR_MIN } from '../src/shared/game.ts';

const PARIS = { lat: 48.8566, lng: 2.3522 };
const LONDON = { lat: 51.5074, lng: -0.1278 };
const NYC = { lat: 40.7128, lng: -74.006 };

test('distance: Paris–London is about 344 km, a place to itself is 0', () => {
  assert.ok(Math.abs(distanceKm(PARIS, LONDON) - 344) < 5);
  assert.equal(distanceKm(PARIS, PARIS), 0);
});

test('bearing: London is north-west of Paris, Paris is east of New York', () => {
  assert.equal(compassFrom(bearingDeg(PARIS, LONDON)), 'NW');
  assert.equal(compassFrom(bearingDeg(NYC, PARIS)), 'NE'); // great-circle heads north-east first
  assert.equal(compassFrom(0), 'N');
  assert.equal(compassFrom(359), 'N');
});

test('year feedback: says which way to go, and how warm', () => {
  // the user's example: photo from 2025, guess 2020 → the photo is younger
  assert.deepEqual(yearFeedback(2020, 2025), { direction: 'younger', diff: 5, heat: 'warm' });
  assert.deepEqual(yearFeedback(1990, 1961), { direction: 'older', diff: 29, heat: 'cold' });
  assert.equal(yearFeedback(1961, 1961).direction, 'exact');
  assert.equal(yearFeedback(1963, 1961).heat, 'hot');
});

test('place feedback: found within 150 km, compass points to the answer, country match', () => {
  const near = placeFeedback({ lat: 48.9, lng: 2.4 }, 'FR', PARIS, 'FR');
  assert.equal(near.found, true);
  assert.equal(near.compass, null);
  const far = placeFeedback(LONDON, 'GB', PARIS, 'FR');
  assert.equal(far.found, false);
  assert.equal(far.compass, 'SE');
  assert.equal(far.sameCountry, false);
  assert.equal(far.heat, 'hot'); // ~340 km
  // a pin 55 km from Kitty Hawk is a find, not a miss
  assert.equal(placeFeedback({ lat: 36.4, lng: -76.1 }, 'US', { lat: 36.0196, lng: -75.6681 }, 'US').found, true);
  assert.equal(placeFeedback(LONDON, null, PARIS, 'FR').sameCountry, false);
});

test('scores: exact = 100, far = 0, closer always scores at least as high', () => {
  assert.equal(yearScore(0), 100);
  assert.equal(yearScore(40), 0);
  assert.ok(yearScore(3) > yearScore(12));
  assert.equal(placeScore(10), 100);
  assert.equal(placeScore(150), 100);
  assert.equal(placeScore(7000), 0);
  assert.ok(placeScore(300) > placeScore(1200));
  assert.ok(placeScore(500) >= 85 && placeScore(1000) >= 70, 'near misses still score well');
});

const tryAt = (n: number, year: number, answerYear: number, at: { lat: number; lng: number }): TryResult => ({
  tryNumber: n,
  guess: { year, location: at, country: null },
  year: yearFeedback(year, answerYear),
  place: placeFeedback(at, null, PARIS, 'FR'),
});

test('a day: solved early earns the bonus, running out of tries does not', () => {
  const solvedIn2 = [tryAt(1, 1950, 1961, NYC), tryAt(2, 1961, 1961, PARIS)];
  assert.equal(isSolved(solvedIn2), true);
  assert.equal(isFinished(solvedIn2), true);
  assert.deepEqual(scoreDay(solvedIn2), { year: 100, place: 100, bonus: 30, total: 230 });
  assert.ok(scoreDay(solvedIn2).total <= MAX_DAILY_SCORE);

  const failed = Array.from({ length: MAX_TRIES }, (_, i) => tryAt(i + 1, 1900, 1961, LONDON));
  assert.equal(isSolved(failed), false);
  assert.equal(isFinished(failed), true);
  assert.equal(scoreDay(failed).bonus, 0);
  assert.equal(shareGrid(failed.slice(0, 2)), '📅 🟥🟥\n📍 🟩🟩');
});

test('sanitizeGuess rejects junk and clamps ranges', () => {
  assert.equal(sanitizeGuess(null), null);
  assert.equal(sanitizeGuess({ year: 'x', location: PARIS }), null);
  assert.equal(sanitizeGuess({ year: 1950, location: { lat: 'a', lng: 0 } }), null);
  assert.deepEqual(sanitizeGuess({ year: 1200.4, location: { lat: 95, lng: 190 }, country: 'fr' }), {
    year: YEAR_MIN,
    location: { lat: 90, lng: -170 },
    country: 'FR',
  });
  assert.equal(sanitizeGuess({ year: 1950, location: PARIS, country: '<script>' })?.country, null);
});

test('day helpers', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(puzzleNumber(LAUNCH_DAY), 1);
  assert.equal(puzzleNumber(addDays(LAUNCH_DAY, 9)), 10);
});
