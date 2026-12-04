/** Screen router for the expanded game view. */
import { useState, type ReactNode } from 'react';
import { useGame } from './hooks/useGame';
import { Dictionary } from './screens/Dictionary';
import { Onboarding } from './screens/Onboarding';
import { Play } from './screens/Play';
import { Results } from './screens/Results';
import { Reveal } from './screens/Reveal';

export const App = () => {
  const { state, actions } = useGame();
  const [showDictionary, setShowDictionary] = useState(false);
  const word = state.init?.words[state.index];

  if (showDictionary) return <Dictionary onBack={() => setShowDictionary(false)} />;

  switch (state.phase) {
    case 'loading':
      return <Centered>Mixing today's paint…</Centered>;
    case 'error':
      return <Centered>Something went wrong. Please reopen the post.</Centered>;
    case 'onboarding':
      return <Onboarding onDone={actions.finishOnboarding} />;
    case 'play':
      return word ? (
        <Play key={word.index} word={word} busy={state.busy} onSubmit={(c) => void actions.submitPick(c)} />
      ) : null;
    case 'reveal':
      return word && state.lastPick ? (
        <Reveal word={word} pick={state.lastPick} busy={state.busy} onNext={() => void actions.next()} />
      ) : null;
    case 'results':
      return state.init && state.finish ? (
        <Results init={state.init} finish={state.finish} onOpenDictionary={() => setShowDictionary(true)} />
      ) : null;
  }
};

const Centered = ({ children }: { children: ReactNode }) => (
  <div className="flex h-full items-center justify-center p-6 text-neutral-500">{children}</div>
);
