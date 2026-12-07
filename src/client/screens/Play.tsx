/**
 * The whole game on one screen: photo, feedback, then a "When / Where" panel and one button.
 * Fits a 360×640 phone viewport without scrolling: the photo takes whatever height is left.
 *
 * A part is locked once it's found (exact year, or pin within FOUND_KM), so the player
 * only works on the other. After the last try the full photo develops, then "See the answer".
 */
import { useEffect, useState, type ReactNode } from 'react';
import type { Guess, InitResponse, LatLng, TryResult } from '../../shared/api';
import { isSolved } from '../../shared/geo';
import { GAME_NAME, MAX_TRIES, YEAR_MAX, YEAR_MIN } from '../../shared/game';
import { MapPicker, type MapMarker } from '../components/MapPicker';
import { preloadMap } from '../map/load';
import { PhotoReveal } from '../components/PhotoReveal';
import { HEAT_DOT } from '../components/heat';
import { Confetti } from '../components/Confetti';
import { TryList } from '../components/TryList';
import { YearPicker } from '../components/YearPicker';
import { Icon } from '../components/Icon';

type Props = {
  init: InitResponse;
  tries: TryResult[];
  finished: boolean;
  busy: boolean;
  error: string | null;
  onGuess: (guess: Guess) => void;
  onSeeResults: () => void;
  onHelp: () => void;
  /** First game: show a short hint for the step the player is on. */
  coach: boolean;
  onDismissCoach: () => void;
};

type Tab = 'when' | 'where';

/** The years still possible after the feedback so far. */
const yearBounds = (tries: TryResult[]) => {
  let min = YEAR_MIN;
  let max = YEAR_MAX;
  for (const t of tries) {
    if (t.year.direction === 'older') max = Math.min(max, t.guess.year - 1);
    if (t.year.direction === 'younger') min = Math.max(min, t.guess.year + 1);
  }
  return { min, max: Math.max(min, max) };
};

export const Play = ({ init, tries, finished, busy, error, onGuess, onSeeResults, onHelp, coach, onDismissCoach }: Props) => {
  const last = tries[tries.length - 1];
  const yearTry = tries.find((t) => t.year.direction === 'exact');
  const placeTry = tries.find((t) => t.place.found);

  const [year, setYear] = useState(yearTry?.guess.year ?? last?.guess.year ?? 1950);
  const [pin, setPin] = useState<LatLng | null>(null);
  const [country, setCountry] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>(yearTry ? 'where' : 'when');
  const [canLeave, setCanLeave] = useState(false);

  // After each answer from the server: keep the found year, go to whichever part is still open.
  const [seenTries, setSeenTries] = useState(tries.length);
  if (seenTries !== tries.length) {
    setSeenTries(tries.length);
    if (yearTry) setYear(yearTry.guess.year);
    else {
      // move the wheels to the nearest year that's still possible
      const open = yearBounds(tries);
      setYear((y) => Math.min(open.max, Math.max(open.min, y)));
    }
    setTab(yearTry ? 'where' : 'when');
  }

  // Fetch the map while the player is still on the year, so "Where" opens instantly.
  useEffect(() => {
    preloadMap().catch(() => {}); // MapPicker retries and shows the error itself
  }, []);

  // Hold the final feedback for a moment before offering the answer.
  useEffect(() => {
    if (!finished) return;
    const t = setTimeout(() => setCanLeave(true), 1400);
    return () => clearTimeout(t);
  }, [finished]);

  const bounds = yearBounds(tries);
  const markers: MapMarker[] = tries
    .filter((t) => t !== placeTry)
    .map((t) => ({ at: t.guess.location, tone: t.place.heat, label: String(t.tryNumber), arrow: t.place.compass }));
  if (placeTry) markers.push({ at: placeTry.guess.location, tone: 'exact', label: '✓' });

  const location = placeTry?.guess.location ?? pin;
  const ready = location !== null;

  const submit = () => {
    if (!ready) {
      setTab('where');
      return;
    }
    onGuess({ year, location, country: placeTry ? placeTry.guess.country : country });
    setPin(null);
    setCountry(null);
  };

  const triesLeft = MAX_TRIES - tries.length;
  const mapMode = tab === 'where' && !finished;
  const solved = isSolved(tries);

  return (
    <div className="mx-auto flex h-full max-w-xl flex-col gap-2 p-3">
      <header className="flex items-center justify-between">
        <h1 className="title flex items-center gap-1.5 text-lg">
          {GAME_NAME} <span className="text-muted">#{init.puzzleNumber}</span>
          <button type="button" onClick={onHelp} aria-label="How to play" className="relative grid h-6 w-6 cursor-pointer place-items-center rounded-full border border-line font-sans text-xs text-muted before:absolute before:-inset-2.5 before:content-[''] hover:text-ink">
            ?
          </button>
        </h1>
        <div className="flex items-center gap-1" aria-label={`${tries.length} of ${MAX_TRIES} tries used`}>
          {Array.from({ length: MAX_TRIES }, (_, i) => {
            const t = tries[i];
            return (
              <span
                key={i}
                className={`h-2.5 w-2.5 rounded-full border ${
                  t ? `${HEAT_DOT[worst(t)]} border-transparent` : 'border-muted/60'
                }`}
              />
            );
          })}
        </div>
      </header>

      <PhotoReveal puzzle={init.puzzle} triesUsed={tries.length} full={finished} className="min-h-[96px] w-full flex-1" />
      {init.puzzle.teaser && !finished && <p className="text-center text-xs text-muted italic">“{init.puzzle.teaser}”</p>}

      <TryList tries={tries} />

      {finished ? (
        <div className="flex animate-fade-up flex-col items-center gap-1 pt-1 text-center">
          {solved && <Confetti />}
          <p className="title text-2xl">{finishLine(tries)}</p>
          <p className="text-sm font-semibold text-muted">{finishNote(tries)}</p>
          <button className={`btn-primary w-full transition-opacity ${canLeave ? '' : 'opacity-0'}`} onClick={onSeeResults} disabled={!canLeave}>
            See the answer <Icon name="arrowRight" />
          </button>
        </div>
      ) : (
        <section className="flex flex-col gap-2">
          {coach && <CoachHint step={coachStep(tries.length, tab)} onDismiss={onDismissCoach} />}
          <div role="tablist" className="grid grid-cols-2 gap-1 rounded-2xl border-2 border-ink bg-raised p-1 text-sm">
            <TabButton active={tab === 'when'} onClick={() => setTab('when')} done={!!yearTry}>
              <Icon name="calendar" />
              <span>
                When · <b className="tabular-nums">{year}</b>
              </span>
            </TabButton>
            <TabButton active={tab === 'where'} onClick={() => setTab('where')} done={!!placeTry}>
              <Icon name="pin" />
              <span>
                Where · {placeTry ? <b>found</b> : pin ? <b>pinned</b> : <span className="opacity-70">tap map</span>}
              </span>
            </TabButton>
          </div>

          {/* the map gets a box shaped like the world, so it fills it; the photo keeps the rest */}
          <div className={mapMode ? 'relative aspect-[3/2] max-h-[58vh] min-h-[176px] w-full' : 'relative h-[176px]'}>
            {tab === 'when' ? (
              <div className="flex h-full flex-col justify-center">
                <YearPicker value={year} onChange={setYear} disabled={busy} locked={!!yearTry} bounds={bounds} />
              </div>
            ) : (
              <MapPicker
                className="h-full w-full"
                value={placeTry ? null : pin}
                markers={markers}
                disabled={busy || !!placeTry}
                focus={last?.guess.location ?? null}
                onChange={(at, c) => {
                  setPin(at);
                  setCountry(c);
                }}
              />
            )}
          </div>

          {error && <p className="text-center text-xs text-cold-ink">Couldn’t send that guess. Check your connection and try again.</p>}
          <button className="btn-primary w-full" disabled={busy} onClick={submit}>
            {busy
              ? 'Developing…'
              : !ready
                ? 'Next: drop a pin on the map'
                : `Guess ${year}${triesLeft === 1 ? ' · last try!' : ` · ${triesLeft} tries left`}`}
          </button>
        </section>
      )}
    </div>
  );
};

/** The one hint that fits where the player is: the year, then the map, then reading the clues. */
type CoachStep = 'year' | 'pin' | 'clues' | null;
const coachStep = (triesMade: number, tab: Tab): CoachStep =>
  triesMade === 0 ? (tab === 'when' ? 'year' : 'pin') : triesMade === 1 ? 'clues' : null;

const HINTS: Record<Exclude<CoachStep, null>, ReactNode> = {
  year: (
    <>
      Guess <b>when</b> and <b>where</b> this photo was taken. Start with the year: spin the wheels.
    </>
  ),
  pin: (
    <>
      <b>Where</b> was it? Tap the map to drop a pin. Pinch or use + to zoom in.
    </>
  ),
  clues: (
    <>
      Read your clues: <b>earlier</b> means an older year, and the arrow points toward the place. Each miss shows more of the photo.
    </>
  ),
};

const CoachHint = ({ step, onDismiss }: { step: CoachStep; onDismiss: () => void }) =>
  step ? (
    <div key={step} role="status" className="flex animate-fade-up items-start gap-2 rounded-2xl border-2 border-ink bg-[#fff8d6] py-2 pr-1 pl-3 text-[13px] leading-snug">
      <Icon name="bulb" className="mt-0.5 h-4 w-4 shrink-0 text-grape" />
      <p className="min-w-0 flex-1">{HINTS[step]}</p>
      <button type="button" onClick={onDismiss} aria-label="Hide tips" className="-my-1 grid h-8 w-8 shrink-0 cursor-pointer place-items-center rounded-full text-muted hover:text-ink">
        <Icon name="close" className="h-4 w-4" />
      </button>
    </div>
  ) : null;

/** The big line once the day is over: cheer for a win, and credit for a near miss. */
const finishLine = (tries: TryResult[]) => {
  if (isSolved(tries)) return tries.length === 1 ? 'First try! Amazing!' : `Got it in ${tries.length}!`;
  const km = Math.min(...tries.map((t) => t.place.distanceKm));
  const years = Math.min(...tries.map((t) => t.year.diff));
  if (km <= 500 && years <= 5) return 'So close!';
  if (km <= 1500 || years <= 10) return 'Nice try!';
  return 'A tricky one!';
};

const finishNote = (tries: TryResult[]) => {
  const km = Math.min(...tries.map((t) => t.place.distanceKm));
  const years = Math.min(...tries.map((t) => t.year.diff));
  const place = tries.some((t) => t.place.found) ? 'place found' : `best pin ${km.toLocaleString()} km away`;
  const year = years === 0 ? 'year spot on' : `${years} year${years === 1 ? '' : 's'} off`;
  return `${place} · ${year}`;
};

/** The colour for a try's dot in the header: the colder of its two chips. */
const ORDER = ['cold', 'cool', 'warm', 'hot', 'exact'] as const;
const worst = (t: TryResult) => ORDER[Math.min(ORDER.indexOf(t.year.heat), ORDER.indexOf(t.place.heat))]!;

const TabButton = ({ active, done, onClick, children }: { active: boolean; done: boolean; onClick: () => void; children: ReactNode }) => (
  <button
    type="button"
    role="tab"
    aria-selected={active}
    onClick={onClick}
    className={`inline-flex min-h-10 cursor-pointer items-center justify-center gap-1.5 truncate rounded-xl px-2 py-1.5 font-semibold transition duration-150 ${
      active ? 'bg-card text-ink shadow-[0_2px_0_var(--color-ink)] ring-2 ring-ink' : 'text-muted hover:text-ink'
    } ${done && !active ? 'text-exact-ink' : ''}`}
  >
    {done && <Icon name="check" className="h-3.5 w-3.5 text-exact-ink" />}
    {children}
  </button>
);
