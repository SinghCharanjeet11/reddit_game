/** Crowd aggregation: running mean colour, hue histogram and a random sample. */
import { redis } from '@devvit/web/server';
import type { CrowdStats, DayKey } from '../../shared/api';
import {
  HUE_BUCKETS,
  type LabSum,
  type Oklch,
  hueBucket,
  meanOf,
  sanitize,
  toOklab,
} from '../../shared/color';
import { CROWD_SAMPLE_SIZE } from '../../shared/game';
import { keys } from './keys';

/** Redis hIncrBy is integer-only, so OKLab floats are stored × SCALE. */
const SCALE = 100_000;

export const recordPick = async (day: DayKey, index: number, color: Oklch, userId: string) => {
  const lab = toOklab(color);
  const sumKey = keys.crowdSum(day, index);
  await Promise.all([
    redis.hIncrBy(sumKey, 'L', Math.round(lab.L * SCALE)),
    redis.hIncrBy(sumKey, 'a', Math.round(lab.a * SCALE)),
    redis.hIncrBy(sumKey, 'b', Math.round(lab.b * SCALE)),
    redis.hIncrBy(sumKey, 'n', 1),
    redis.hIncrBy(keys.crowdHue(day, index), String(hueBucket(color.h)), 1),
    // random score ⇒ zRange(0, N) is a random sample
    redis.zAdd(keys.crowdSample(day, index), {
      member: `${userId}|${JSON.stringify(color)}`,
      score: Math.random(),
    }),
  ]);
};

export const getCrowdSum = async (day: DayKey, index: number): Promise<LabSum> => {
  const raw = await redis.hGetAll(keys.crowdSum(day, index));
  const num = (v: string | undefined) => (v ? Number(v) : 0);
  return {
    L: num(raw.L) / SCALE,
    a: num(raw.a) / SCALE,
    b: num(raw.b) / SCALE,
    n: num(raw.n),
  };
};

export const getCrowdStats = async (day: DayKey, index: number): Promise<CrowdStats> => {
  const [sum, hueRaw, sampleRaw] = await Promise.all([
    getCrowdSum(day, index),
    redis.hGetAll(keys.crowdHue(day, index)),
    redis.zRange(keys.crowdSample(day, index), 0, CROWD_SAMPLE_SIZE - 1, { by: 'rank' }),
  ]);

  const hueHistogram = Array.from({ length: HUE_BUCKETS }, (_, i) => Number(hueRaw[String(i)] ?? 0));

  const sample = sampleRaw
    .map(({ member }) => {
      const json = member.slice(member.indexOf('|') + 1);
      try {
        return sanitize(JSON.parse(json));
      } catch {
        return null;
      }
    })
    .filter((c): c is Oklch => c !== null);

  return { count: sum.n, mean: meanOf(sum), hueHistogram, sample };
};
