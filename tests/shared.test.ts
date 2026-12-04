/**
 * Unit tests for the shared pure logic (scoring + dates).
 * Run: npm run test:unit
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  addToSum,
  distance,
  emptySum,
  hueBucket,
  meanOf,
  sanitize,
  scoreFromDistance,
} from '../src/shared/color.ts';
import { addDays, puzzleNumber, LAUNCH_DAY } from '../src/shared/game.ts';

test('identical colours score 100, very different colours score 0', () => {
  const red = { l: 0.6, c: 0.2, h: 30 };
  const teal = { l: 0.6, c: 0.2, h: 200 };
  assert.equal(scoreFromDistance(distance(red, red)), 100);
  assert.equal(scoreFromDistance(distance(red, teal)), 0);
});

test('closer picks always score at least as high', () => {
  const target = { l: 0.6, c: 0.15, h: 120 };
  const near = { l: 0.62, c: 0.15, h: 125 };
  const far = { l: 0.4, c: 0.1, h: 160 };
  assert.ok(scoreFromDistance(distance(target, near)) > scoreFromDistance(distance(target, far)));
});

test('mean of identical picks is that pick', () => {
  const c = { l: 0.5, c: 0.1, h: 90 };
  const mean = meanOf(addToSum(addToSum(emptySum(), c), c));
  assert.ok(mean);
  assert.ok(distance(mean, c) < 1e-9);
  assert.equal(meanOf(emptySum()), null);
});

test('sanitize rejects junk and clamps ranges', () => {
  assert.equal(sanitize(null), null);
  assert.equal(sanitize({ l: 'x', c: 0, h: 0 }), null);
  assert.deepEqual(sanitize({ l: 2, c: -1, h: 370 }), { l: 1, c: 0, h: 10 });
});

test('hue buckets wrap around', () => {
  assert.equal(hueBucket(0), hueBucket(360));
  assert.equal(hueBucket(-10), hueBucket(350));
});

test('day helpers', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(puzzleNumber(LAUNCH_DAY), 1);
  assert.equal(puzzleNumber(addDays(LAUNCH_DAY, 9)), 10);
});
