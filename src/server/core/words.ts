/** Which words are played on which day. */
import { redis } from '@devvit/web/server';
import type { DayKey } from '../../shared/api';
import { WORDS_PER_DAY, puzzleNumber } from '../../shared/game';
import { WORD_BANK } from '../data/wordbank';
import { keys } from './keys';

/**
 * Returns the words for a day and freezes them in Redis the first time,
 * so later edits to the word bank never change a puzzle people already played.
 */
export const getWordsForDay = async (day: DayKey): Promise<string[]> => {
  const frozen = await redis.get(keys.dayWords(day));
  if (frozen) return parseWords(frozen);

  const words = (await takeFromQueue()) ?? fromBank(day);
  await redis.set(keys.dayWords(day), JSON.stringify(words));
  return words;
};

const fromBank = (day: DayKey): string[] => {
  const n = Math.max(0, puzzleNumber(day) - 1);
  return WORD_BANK[n % WORD_BANK.length] ?? [];
};

/**
 * Mod-curated queue (and later: top community suggestions) wins over the bank.
 * TODO(Member A): fill this from the moderator form / top suggestions.
 */
const takeFromQueue = async (): Promise<string[] | null> => {
  const raw = await redis.get(keys.wordQueue());
  if (!raw) return null;
  const queue = parseWords(raw);
  if (queue.length < WORDS_PER_DAY) return null;
  const today = queue.slice(0, WORDS_PER_DAY);
  await redis.set(keys.wordQueue(), JSON.stringify(queue.slice(WORDS_PER_DAY)));
  return today;
};

const parseWords = (raw: string): string[] => {
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value) ? value.filter((w): w is string => typeof w === 'string') : [];
  } catch {
    return [];
  }
};
