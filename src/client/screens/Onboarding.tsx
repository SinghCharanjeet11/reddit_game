/**
 * First-time explainer: three quick animated cards (swipe or tap through), skippable.
 * No wall of text: one idea per card, shown rather than told.
 */
import { useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { GAME_NAME, MAX_TRIES } from '../../shared/game';
import { CompassArrow, Icon } from '../components/Icon';

type Card = { title: string; body: string; art: ReactNode };

const CARDS: Card[] = [
  {
    title: 'One photo a day',
    body: 'You start zoomed in on a detail. Every miss shows a little more.',
    art: (
      <div className="print relative h-28 w-40 overflow-hidden">
        <div className="h-full w-full rounded-[3px] bg-[linear-gradient(160deg,oklch(75%_0.03_70),oklch(45%_0.04_60))]" />
        <div className="absolute inset-1.5 rounded-[3px] border-2 border-accent motion-safe:animate-[zoomout_2.4s_ease-in-out_infinite_alternate]" />
      </div>
    ),
  },
  {
    title: 'Guess when and where',
    body: 'Spin the wheels to pick a year, then tap the map to drop a pin.',
    art: (
      <div className="flex items-center gap-3">
        <span className="title rounded-lg bg-[oklch(22%_0.02_50)] px-3 py-2 text-2xl text-[oklch(92%_0.02_80)] tabular-nums motion-safe:animate-[nudge_1.6s_ease-in-out_infinite_alternate]">
          1903
        </span>
        <Icon name="pin" className="h-10 w-10 text-accent motion-safe:animate-[bob_1.2s_cubic-bezier(0.45,0,0.55,1)_infinite_alternate]" />
      </div>
    ),
  },
  {
    title: `Follow the clues · ${MAX_TRIES} tries`,
    body: 'Earlier or later? How far, and which way? Get both right to win.',
    art: (
      <div className="flex w-56 flex-col gap-1 text-[13px]">
        <div className="grid animate-land grid-cols-2 gap-1">
          <span className="flex items-center justify-between rounded-md border border-cold/60 bg-cold/20 px-2 py-1">
            1950
            <span className="inline-flex items-center gap-0.5">
              <Icon name="arrowLeft" className="h-3.5 w-3.5" /> earlier
            </span>
          </span>
          <span className="flex items-center justify-between rounded-md border border-cool/60 bg-cool/20 px-2 py-1">
            2.4k km <CompassArrow dir="NE" />
          </span>
        </div>
        <div className="grid animate-land grid-cols-2 gap-1 [animation-delay:400ms]">
          <span className="flex items-center justify-between rounded-md border border-hot/60 bg-hot/20 px-2 py-1">
            1905
            <span className="inline-flex items-center gap-0.5">
              <Icon name="arrowLeft" className="h-3.5 w-3.5" /> earlier
            </span>
          </span>
          <span className="inline-flex items-center gap-1 rounded-md border border-exact bg-exact/20 px-2 py-1">
            <Icon name="check" className="h-3.5 w-3.5" /> found
          </span>
        </div>
      </div>
    ),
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
          Skip
        </button>
      </div>

      <div key={i} className="flex flex-1 animate-fade-up flex-col items-center justify-center gap-6 text-center">
        <div className="grid h-36 place-items-center">{card.art}</div>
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
          {last ? 'Develop today’s photo' : 'Next'}
        </button>
      </div>
    </div>
  );
};
