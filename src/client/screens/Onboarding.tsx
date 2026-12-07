/**
 * "How to play", behind the ? button: three quick animated cards (swipe or tap through).
 * New players don't see it first: they learn from the hints in the Play screen.
 */
import { useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { GAME_NAME, MAX_TRIES } from '../../shared/game';
import { IntroClues, IntroGuess, IntroPhoto } from '../components/IntroArt';

type Card = { title: string; body: string; art: ReactNode };

const CARDS: Card[] = [
  {
    title: 'One photo a day',
    body: 'You start zoomed in on a detail. Every miss shows a little more.',
    art: <IntroPhoto />,
  },
  {
    title: 'Guess when and where',
    body: 'Spin the wheels to pick a year, then tap the map to drop a pin.',
    art: <IntroGuess />,
  },
  {
    title: `Follow the clues · ${MAX_TRIES} tries`,
    body: 'Earlier or later? How far, and which way? Get both right to win.',
    art: <IntroClues />,
  },
];

export const Onboarding = ({ onDone }: { onDone: () => void }) => {
  const [i, setI] = useState(0);
  const startX = useRef<number | null>(null);
  const card = CARDS[i]!;
  const last = i === CARDS.length - 1;

  const next = () => (last ? onDone() : setI(i + 1));

  const onPointerDown = (e: PointerEvent) => {
    startX.current = e.clientX;
  };
  const onPointerUp = (e: PointerEvent) => {
    if (startX.current === null) return;
    const dx = e.clientX - startX.current;
    startX.current = null;
    if (dx < -40) next();
    else if (dx > 40 && i > 0) setI(i - 1);
  };

  return (
    <div className="mx-auto flex h-full max-w-md flex-col p-5" onPointerDown={onPointerDown} onPointerUp={onPointerUp}>
      <div className="flex items-center justify-between">
        <span className="title text-lg">{GAME_NAME}</span>
        <button type="button" className="btn-ghost" onClick={onDone}>
          Close
        </button>
      </div>

      <div key={i} className="flex flex-1 animate-fade-up flex-col items-center justify-center gap-6 text-center">
        <div className="grid h-44 place-items-center">{card.art}</div>
        <div className="flex flex-col gap-2">
          <h1 className="title text-3xl">{card.title}</h1>
          <p className="mx-auto max-w-xs text-muted">{card.body}</p>
        </div>
      </div>

      <div className="flex flex-col items-center gap-4">
        <div className="flex gap-2" aria-label={`Step ${i + 1} of ${CARDS.length}`}>
          {CARDS.map((_, j) => (
            <span key={j} className={`h-1.5 rounded-full transition-all ${j === i ? 'w-6 bg-accent' : 'w-1.5 bg-line'}`} />
          ))}
        </div>
        <button className="btn-primary w-full" onClick={next}>
          {last ? 'Back to the photo' : 'Next'}
        </button>
      </div>
    </div>
  );
};
