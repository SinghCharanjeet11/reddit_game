/** Crowd aggregation: first-try pins, first-try years, and how everyone scored. */
import { redis } from '@devvit/web/server';
import type { CrowdStats, DayKey, Guess, LatLng } from '../../shared/api';
import { CROWD_SAMPLE_SIZE, YEAR_BUCKET, YEAR_MAX, YEAR_MIN } from '../../shared/game';
import { keys } from './keys';

const BUCKETS = Math.floor((YEAR_MAX - YEAR_MIN) / YEAR_BUCKET) + 1;
const bucketOf = (year: number) => Math.min(BUCKETS - 1, Math.max(0, Math.floor((year - YEAR_MIN) / YEAR_BUCKET)));

/** Call on a player's FIRST try only: that's the crowd's "first instinct". */
export const recordFirstGuess = async (day: DayKey, guess: Guess, userId: string) => {
  await Promise.all([
    redis.hIncrBy(keys.crowdTotals(day), 'players', 1),
    redis.hIncrBy(keys.crowdYears(day), String(bucketOf(guess.year)), 1),
    // random score ⇒ zRange(0, N) is a random sample
    redis.zAdd(keys.crowdPins(day), {
      member: `${userId}|${guess.location.lat.toFixed(3)},${guess.location.lng.toFixed(3)}`,
      score: Math.random(),
    }),
  ]);
};

/** Call once when a player's day ends. */
export const recordFinish = async (day: DayKey, total: number) => {
  await Promise.all([
    redis.hIncrBy(keys.crowdTotals(day), 'finished', 1),
    redis.hIncrBy(keys.crowdTotals(day), 'totalScore', total),
  ]);
};

export const getPlayersToday = async (day: DayKey): Promise<number> =>
  Number((await redis.hGet(keys.crowdTotals(day), 'players')) ?? 0);

export const getCrowdTotals = async (day: DayKey) => {
  const raw = await redis.hGetAll(keys.crowdTotals(day));
  const finished = Number(raw.finished ?? 0);
  return {
    players: Number(raw.players ?? 0),
    finished,
    averageScore: finished ? Math.round(Number(raw.totalScore ?? 0) / finished) : 0,
  };
};

/**
 * @param percentile share of finished players this player beat, computed by the caller
 *                   from the leaderboard (null when the player hasn't finished).
 */
export const getCrowdStats = async (day: DayKey, percentile: number | null): Promise<CrowdStats> => {
  const [totals, yearsRaw, pinsRaw] = await Promise.all([
    getCrowdTotals(day),
    redis.hGetAll(keys.crowdYears(day)),
    redis.zRange(keys.crowdPins(day), 0, CROWD_SAMPLE_SIZE - 1, { by: 'rank' }),
  ]);

  const yearHistogram = Array.from({ length: BUCKETS }, (_, i) => Number(yearsRaw[String(i)] ?? 0));
  const pins = pinsRaw
    .map(({ member }) => parsePin(member.slice(member.indexOf('|') + 1)))
    .filter((p): p is LatLng => p !== null);

  return { players: totals.players, pins, yearHistogram, averageScore: totals.averageScore, percentile };
};

const parsePin = (raw: string): LatLng | null => {
  const [lat, lng] = raw.split(',').map(Number);
  return Number.isFinite(lat) && Number.isFinite(lng) ? { lat: lat!, lng: lng! } : null;
};
