/**
 * Colour maths shared by client and server.
 *
 * We work in OKLCH / OKLab because distances there match how different two
 * colours *look* to a human – which is exactly what "how close were you to the
 * crowd?" needs. Pure functions only: no DOM, no Redis, easy to unit test.
 */

/** l: lightness 0..1, c: chroma 0..~0.37, h: hue in degrees 0..360 */
export type Oklch = { l: number; c: number; h: number };

export type Oklab = { L: number; a: number; b: number };

export const HUE_BUCKETS = 36; // 10° per bucket

export const toOklab = ({ l, c, h }: Oklch): Oklab => {
  const rad = (h * Math.PI) / 180;
  return { L: l, a: c * Math.cos(rad), b: c * Math.sin(rad) };
};

export const toOklch = ({ L, a, b }: Oklab): Oklch => {
  const c = Math.sqrt(a * a + b * b);
  let h = (Math.atan2(b, a) * 180) / Math.PI;
  if (h < 0) h += 360;
  return { l: L, c, h };
};

/** Perceptual distance (ΔE in OKLab). 0 = identical, ~0.5 = very different. */
export const distance = (x: Oklch, y: Oklch): number => {
  const p = toOklab(x);
  const q = toOklab(y);
  return Math.hypot(p.L - q.L, p.a - q.a, p.b - q.b);
};

/**
 * Turn a distance into a friendly 0..100 score.
 * Tuning knob: DISTANCE_FOR_ZERO – distances at or beyond this score 0.
 */
export const DISTANCE_FOR_ZERO = 0.35;

export const scoreFromDistance = (d: number): number => {
  const t = Math.min(1, Math.max(0, d / DISTANCE_FOR_ZERO));
  // ease-out so "close-ish" still feels rewarding
  return Math.round(100 * (1 - t) ** 1.5);
};

/** Sum accumulator stored on the server so the mean is O(1) to update. */
export type LabSum = { L: number; a: number; b: number; n: number };

export const emptySum = (): LabSum => ({ L: 0, a: 0, b: 0, n: 0 });

export const addToSum = (sum: LabSum, color: Oklch): LabSum => {
  const lab = toOklab(color);
  return { L: sum.L + lab.L, a: sum.a + lab.a, b: sum.b + lab.b, n: sum.n + 1 };
};

export const meanOf = (sum: LabSum): Oklch | null =>
  sum.n === 0 ? null : toOklch({ L: sum.L / sum.n, a: sum.a / sum.n, b: sum.b / sum.n });

export const hueBucket = (h: number): number =>
  Math.floor((((h % 360) + 360) % 360) / (360 / HUE_BUCKETS)) % HUE_BUCKETS;

/** CSS colour string, e.g. for `style={{ background: toCss(c) }}`. */
export const toCss = ({ l, c, h }: Oklch): string =>
  `oklch(${(l * 100).toFixed(1)}% ${c.toFixed(3)} ${h.toFixed(1)})`;

/** Clamp/validate untrusted input (the server must never trust the client). */
export const sanitize = (raw: unknown): Oklch | null => {
  if (typeof raw !== 'object' || raw === null) return null;
  const { l, c, h } = raw as Record<string, unknown>;
  if (typeof l !== 'number' || typeof c !== 'number' || typeof h !== 'number') return null;
  if (![l, c, h].every(Number.isFinite)) return null;
  return {
    l: Math.min(1, Math.max(0, l)),
    c: Math.min(0.4, Math.max(0, c)),
    h: ((h % 360) + 360) % 360,
  };
};
