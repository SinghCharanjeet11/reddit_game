/**
 * First-time explainer. Judges want: get to play fast, contextual hints, no wall of text.
 * TODO(Member B): 2–3 animated cards max, or a guided first try instead of cards
 * (e.g. arrows pointing at the year picker, then the map).
 */
import { GAME_NAME, MAX_TRIES } from '../../shared/game';

export const Onboarding = ({ onDone }: { onDone: () => void }) => (
  <div className="flex h-full flex-col items-center justify-center gap-6 p-6 text-center">
    <h1 className="text-3xl font-bold">{GAME_NAME}</h1>
    <ol className="flex max-w-xs flex-col gap-2 text-neutral-600 dark:text-neutral-300">
      <li>1. Look at the photo. At first you only see a small part of it.</li>
      <li>2. Guess the year and drop a pin where it was taken.</li>
      <li>3. We tell you older or younger, and how far and which way. You get {MAX_TRIES} tries.</li>
    </ol>
    <button className="btn-primary" onClick={onDone}>
      Let's go
    </button>
  </div>
);
