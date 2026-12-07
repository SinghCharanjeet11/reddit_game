/**
 * The game's state machine. Screens are dumb: they render `state` and call `actions`.
 *
 *   loading (init, then the photo) → play (up to 5 tries) → results
 *
 * First-time players go straight to the photo with `coach` on: short hints appear in
 * place as they play. The 3 "how to play" cards are only behind the ? button.
 *
 * OWNER: Member B.
 */
import { useCallback, useEffect, useState } from 'react';
import type { DaySummary, Guess, InitResponse, TryResult } from '../../shared/api';
import { api } from '../api/client';

export type Phase = 'loading' | 'error' | 'onboarding' | 'play' | 'results';

export type GameState = {
  phase: Phase;
  init: InitResponse | null;
  tries: TryResult[];
  summary: DaySummary | null;
  error: string | null;
  busy: boolean;
  /** Show the in-game hints (first game only). */
  coach: boolean;
};

const ONBOARDED_KEY = 'whenandwhere:onboarded';

/** Long enough for the loading screen's "developing" moment to read; skipped if loading was slower. */
const MIN_LOADING_MS = 1000;
/** Never hold the game back longer than this for a slow photo. */
const MAX_PRELOAD_MS = 4000;

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, Math.max(0, ms)));

const preload = (src: string) =>
  new Promise<void>((done) => {
    const img = new Image();
    img.onload = img.onerror = () => done();
    img.src = src;
    setTimeout(done, MAX_PRELOAD_MS);
  });

/** Devvit Journeys "App.Ready": tells Reddit the game is interactive (Games tab). Never in mock mode. */
const reportAppReady = () => {
  if (import.meta.env.VITE_MOCK === 'true') return;
  import('@devvit/analytics/client/reddit')
    .then(({ telemetry }) => telemetry.appReady())
    .catch(() => {
      // telemetry must never break the game
    });
};

const seenOnboarding = () => {
  try {
    return localStorage.getItem(ONBOARDED_KEY) === '1';
  } catch {
    return false;
  }
};

const markOnboarded = () => {
  try {
    localStorage.setItem(ONBOARDED_KEY, '1');
  } catch {
    // storage can be blocked in webviews; the hints just show again next time
  }
};

export const useGame = () => {
  const [state, setState] = useState<GameState>({
    phase: 'loading',
    init: null,
    tries: [],
    summary: null,
    error: null,
    busy: false,
    coach: false,
  });

  useEffect(() => {
    const load = async () => {
      try {
        const opened = performance.now();
        const init = await api.init();
        // Show the photo developing on the loading screen, and open only once it has arrived.
        setState((s) => ({ ...s, init }));
        await Promise.all([preload(init.puzzle.image), wait(MIN_LOADING_MS - (performance.now() - opened))]);
        const firstTime = init.stats.gamesPlayed === 0 && init.tries.length === 0 && !seenOnboarding();
        setState((s) => ({
          ...s,
          init,
          tries: init.tries,
          summary: init.summary,
          phase: init.summary ? 'results' : 'play',
          coach: firstTime,
        }));
        reportAppReady();
      } catch (err) {
        setState((s) => ({ ...s, phase: 'error', error: String(err) }));
      }
    };
    void load();
  }, []);

  const finishOnboarding = useCallback(() => {
    setState((s) => ({ ...s, phase: s.summary ? 'results' : 'play' }));
  }, []);

  /** "How to play" from the Play screen. */
  const showHelp = useCallback(() => setState((s) => ({ ...s, phase: 'onboarding' })), []);

  const submitGuess = useCallback(async (guess: Guess) => {
    setState((s) => ({ ...s, busy: true, error: null }));
    try {
      const res = await api.guess(guess);
      setState((s) => ({ ...s, tries: res.tries, summary: res.summary, busy: false }));
    } catch (err) {
      setState((s) => ({ ...s, busy: false, error: String(err) }));
    }
  }, []);

  const dismissCoach = useCallback(() => {
    markOnboarded();
    setState((s) => ({ ...s, coach: false }));
  }, []);

  /** Called by the Play screen after it has shown the last try's feedback. */
  const showResults = useCallback(() => setState((s) => (s.summary ? { ...s, phase: 'results' } : s)), []);

  return { state, actions: { finishOnboarding, showHelp, submitGuess, showResults, dismissCoach } } as const;
};
