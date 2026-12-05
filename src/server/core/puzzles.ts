/** Which photo is played on which day. */
import { redis } from '@devvit/web/server';
import type { DayKey, PuzzleAnswer, PuzzlePrompt } from '../../shared/api';
import { puzzleNumber } from '../../shared/game';
import { PHOTO_BANK } from '../data/photos';
import { keys } from './keys';

/** A full puzzle as stored on the server. The client only ever sees `toPrompt(p)` until the day is over. */
export type Puzzle = PuzzlePrompt & PuzzleAnswer & { id: string };

export const toPrompt = (p: Puzzle): PuzzlePrompt => ({ image: p.image, focus: p.focus, teaser: p.teaser });

export const toAnswer = (p: Puzzle): PuzzleAnswer => ({
  year: p.year,
  location: p.location,
  place: p.place,
  country: p.country,
  title: p.title,
  credit: p.credit,
  sourceUrl: p.sourceUrl,
});

/**
 * Returns the puzzle for a day and freezes it in Redis the first time,
 * so later edits to the photo bank never change a puzzle people already played.
 */
export const getPuzzleForDay = async (day: DayKey): Promise<Puzzle> => {
  const frozen = parsePuzzle(await redis.get(keys.dayPuzzle(day)));
  if (frozen) return frozen;

  const puzzle = (await takeFromQueue()) ?? fromBank(day);
  await redis.set(keys.dayPuzzle(day), JSON.stringify(puzzle));
  return puzzle;
};

/** Read-only: the frozen puzzle for a past day, or null if that day never had one. */
export const peekPuzzle = async (day: DayKey): Promise<Puzzle | null> =>
  parsePuzzle(await redis.get(keys.dayPuzzle(day)));

const fromBank = (day: DayKey): Puzzle => {
  const n = Math.max(0, puzzleNumber(day) - 1);
  return PHOTO_BANK[n % PHOTO_BANK.length]!;
};

/** Mod-curated queue (filled by the "queue a photo" form) wins over the bank. */
const takeFromQueue = async (): Promise<Puzzle | null> => {
  const queue = await getQueue();
  const [next, ...rest] = queue;
  if (!next) return null;
  await redis.set(keys.puzzleQueue(), JSON.stringify(rest));
  return next;
};

export const getQueue = async (): Promise<Puzzle[]> => {
  const raw = await redis.get(keys.puzzleQueue());
  if (!raw) return [];
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value) ? value.map((v) => parsePuzzle(JSON.stringify(v))).filter((p): p is Puzzle => !!p) : [];
  } catch {
    return [];
  }
};

export const enqueuePuzzle = async (puzzle: Puzzle) => {
  const queue = await getQueue();
  await redis.set(keys.puzzleQueue(), JSON.stringify([...queue, puzzle]));
  return queue.length + 1;
};

const parsePuzzle = (raw: string | undefined | null): Puzzle | null => {
  if (!raw) return null;
  try {
    const p = JSON.parse(raw) as Partial<Puzzle>;
    if (
      typeof p.id !== 'string' ||
      typeof p.image !== 'string' ||
      typeof p.year !== 'number' ||
      typeof p.location?.lat !== 'number' ||
      typeof p.location?.lng !== 'number' ||
      typeof p.country !== 'string'
    ) {
      return null;
    }
    return p as Puzzle;
  } catch {
    return null;
  }
};
