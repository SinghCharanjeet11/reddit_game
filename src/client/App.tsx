/** Screen router for the expanded game view. */
import { useState, type ReactNode } from 'react';
import { useGame } from './hooks/useGame';
import { Archive } from './screens/Archive';
import { Onboarding } from './screens/Onboarding';
import { Play } from './screens/Play';
import { Results } from './screens/Results';
import { Icon } from './components/Icon';

export const App = () => {
  const { state, actions } = useGame();
  const [showArchive, setShowArchive] = useState(false);

  if (showArchive) return <Archive onBack={() => setShowArchive(false)} />;

  switch (state.phase) {
    case 'loading':
      return (
        <Centered>
          <div className="print h-24 w-32 animate-pulse" />
          <p className="title text-lg">Developing today's photo…</p>
        </Centered>
      );
    case 'error':
      return (
        <Centered>
          <Icon name="film" className="h-9 w-9 text-muted" />
          <p className="title text-lg">The film got stuck.</p>
          <button className="btn-secondary" onClick={() => window.location.reload()}>
            Try again
          </button>
        </Centered>
      );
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
          onHelp={actions.showHelp}
          coach={state.coach}
          onDismissCoach={actions.dismissCoach}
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
  <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center text-muted">{children}</div>
);
