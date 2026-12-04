/**
 * The game's state machine. Screens are dumb: they render `state` and call `actions`.
 *
 *   loading → (onboarding) → play ⇄ reveal → … → results
 *
 * OWNER: Member B.
 */
import { useCallback, useEffect, useState } from 'react';
import type { FinishResponse, InitResponse, PickResponse } from '../../shared/api';
import type { Oklch } from '../../shared/color';
import { WORDS_PER_DAY } from '../../shared/game';
import { api } from '../api/client';

export type Phase = 'loading' | 'error' | 'onboarding' | 'play' | 'reveal' | 'results';

export type GameState = {
  phase: Phase;
  init: InitResponse | null;
  /** Index of the word currently being played. */
  index: number;
  lastPick: PickResponse | null;
  finish: FinishResponse | null;
  error: string | null;
  busy: boolean;
};

const ONBOARDED_KEY = 'hueknew:onboarded';

export const useGame = () => {
  const [state, setState] = useState<GameState>({
    phase: 'loading',
    init: null,
    index: 0,
    lastPick: null,
    finish: null,
    error: null,
    busy: false,
  });

  const goToResults = useCallback(async () => {
    const finish = await api.finish();
    setState((s) => ({ ...s, phase: 'results', finish, busy: false }));
  }, []);

  useEffect(() => {
    const load = async () => {
      try {
        const init = await api.init();
        const done = init.results?.length ?? 0;
        if (done >= WORDS_PER_DAY) {
          setState((s) => ({ ...s, init }));
          await goToResults();
          return;
        }
        const firstTime = init.stats.gamesPlayed === 0 && !localStorage.getItem(ONBOARDED_KEY);
        setState((s) => ({ ...s, init, index: done, phase: firstTime ? 'onboarding' : 'play' }));
      } catch (err) {
        setState((s) => ({ ...s, phase: 'error', error: String(err) }));
      }
    };
    void load();
  }, [goToResults]);

  const finishOnboarding = useCallback(() => {
    localStorage.setItem(ONBOARDED_KEY, '1');
    setState((s) => ({ ...s, phase: 'play' }));
  }, []);

  const submitPick = useCallback(
    async (color: Oklch) => {
      setState((s) => ({ ...s, busy: true }));
      try {
        const lastPick = await api.pick({ index: state.index, color });
        setState((s) => ({ ...s, phase: 'reveal', lastPick, busy: false }));
      } catch (err) {
        setState((s) => ({ ...s, busy: false, error: String(err) }));
      }
    },
    [state.index]
  );

  const next = useCallback(async () => {
    const nextIndex = state.index + 1;
    if (nextIndex >= WORDS_PER_DAY) {
      setState((s) => ({ ...s, busy: true }));
      await goToResults();
    } else {
      setState((s) => ({ ...s, phase: 'play', index: nextIndex, lastPick: null }));
    }
  }, [state.index, goToResults]);

  return { state, actions: { finishOnboarding, submitPick, next } } as const;
};
