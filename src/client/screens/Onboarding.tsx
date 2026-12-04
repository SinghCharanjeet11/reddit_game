/**
 * First-time explainer. Judges want: get to play fast, contextual hints, no wall of text.
 * TODO(Member B): 2–3 animated cards max, or a guided first word instead of cards.
 */
import { GAME_NAME } from '../../shared/game';

export const Onboarding = ({ onDone }: { onDone: () => void }) => (
  <div className="flex h-full flex-col items-center justify-center gap-6 p-6 text-center">
    <h1 className="text-3xl font-bold">{GAME_NAME}</h1>
    <ol className="flex max-w-xs flex-col gap-2 text-neutral-600 dark:text-neutral-300">
      <li>1. You get a word.</li>
      <li>2. Pick the colour it feels like.</li>
      <li>3. Score points for thinking like the crowd.</li>
    </ol>
    <button className="btn-primary" onClick={onDone}>
      Let's paint
    </button>
  </div>
);
