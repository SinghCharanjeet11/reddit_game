/**
 * Devvit Journeys: telemetry Reddit uses for game discovery (Games tab, analytics).
 * One journey = one player's run at one day's photo.
 *
 *   first guess  → Journey.Start (an explicit action, as the guidelines require)
 *   each guess   → Journey.Progress (tries used / MAX_TRIES)
 *   day finished → Journey.End { complete: true, game: { win: solved, score } }
 *
 * The client only sends App.Ready (see `appReady` route in routes/api.ts).
 * Events are dropped by Reddit until the app passes the Journeys review, and
 * telemetry must never break a guess, so every call here swallows its errors.
 * No PII in `action` / `actionDetails`.
 */
import { telemetry } from '@devvit/analytics/server/reddit';
import { redis } from '@devvit/web/server';
import type { DayKey } from '../../shared/api';
import { MAX_TRIES } from '../../shared/game';
import { keys } from './keys';

const TWO_DAYS = 2 * 24 * 60 * 60;

const journeyFor = async (
  day: DayKey,
  userId: string
): Promise<string | null> => {
  const key = keys.playerJourney(day, userId);
  const existing = await redis.get(key);
  if (existing) return existing;
  const { journeyId } = await telemetry.startJourney();
  if (!journeyId) return null; // not allowlisted yet, or the plugin declined
  await redis.set(key, journeyId);
  await redis.expire(key, TWO_DAYS);
  return journeyId;
};

/** Record one guess. `finished` = the day is over for this player. */
export const trackGuess = async (
  day: DayKey,
  userId: string,
  tryNumber: number,
  outcome:
    { finished: false } | { finished: true; solved: boolean; score: number }
) => {
  try {
    const journeyId = await journeyFor(day, userId);
    if (!journeyId) return;
    if (outcome.finished) {
      await telemetry.endJourney({
        journeyId,
        complete: true,
        game: { win: outcome.solved, score: outcome.score },
      });
      await redis.del(keys.playerJourney(day, userId));
    } else {
      await telemetry.journeyProgress({
        journeyId,
        progress: tryNumber / MAX_TRIES,
        action: 'guess',
      });
    }
  } catch (err) {
    console.error('journeys: trackGuess failed', err);
  }
};

/** App.Ready, sent by the client once the game is interactive. */
export const appReady = async () => {
  try {
    return await telemetry.appReady();
  } catch (err) {
    console.error('journeys: appReady failed', err);
    return null;
  }
};
