/**
 * The game's state machine. Screens are dumb: they render `state` and call `actions`.
 *
 *   loading → play (up to 5 tries) → results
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
        const init = await api.init();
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
