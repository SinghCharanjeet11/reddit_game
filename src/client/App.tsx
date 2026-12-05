/** Screen router for the expanded game view. */
import { useState, type ReactNode } from 'react';
import { useGame } from './hooks/useGame';
import { Archive } from './screens/Archive';
import { Onboarding } from './screens/Onboarding';
import { Play } from './screens/Play';
import { Results } from './screens/Results';

export const App = () => {
  const { state, actions } = useGame();
  const [showArchive, setShowArchive] = useState(false);

  if (showArchive) return <Archive onBack={() => setShowArchive(false)} />;

  switch (state.phase) {
    case 'loading':
      return <Centered>Developing today's photo…</Centered>;
    case 'error':
      return <Centered>Something went wrong. Please reopen the post.</Centered>;
    case 'onboarding':
      return <Onboarding onDone={actions.finishOnboarding} />;
    case 'play':
      return state.init ? (
        <Play
          init={state.init}
          tries={state.tries}
          finished={state.summary !== null}
          busy={state.busy}
          error={state.error}
          onGuess={(g) => void actions.submitGuess(g)}
          onSeeResults={actions.showResults}
        />
      ) : null;
    case 'results':
      return state.init && state.summary ? (
        <Results
          init={state.init}
          tries={state.tries}
          summary={state.summary}
          onOpenArchive={() => setShowArchive(true)}
        />
      ) : null;
  }
};

const Centered = ({ children }: { children: ReactNode }) => (
  <div className="flex h-full items-center justify-center p-6 text-neutral-500">{children}</div>
);
