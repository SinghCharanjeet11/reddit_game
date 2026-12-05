/**
 * The whole game on one screen: photo, year, map, feedback, submit.
 * Everything must fit one phone viewport (360×640) without scrolling, inside the Reddit app.
 *
 * TODO(Member B):
 *  - layout: photo on top, year + map below; maybe tabs "When" / "Where" if it doesn't fit
 *  - lock a part once it's found (year exact or place found) so the player only works on the other
 *  - after the last try, hold the final feedback ~1s, then "See the answer"
 */
import { useState } from 'react';
import type { Guess, InitResponse, LatLng, TryResult } from '../../shared/api';
import { yearFound, placeFound } from '../../shared/geo';
import { GAME_NAME, MAX_TRIES } from '../../shared/game';
import { MapPicker, type MapMarker } from '../components/MapPicker';
import { PhotoReveal } from '../components/PhotoReveal';
import { TryList } from '../components/TryList';
import { YearPicker } from '../components/YearPicker';

type Props = {
  init: InitResponse;
  tries: TryResult[];
  finished: boolean;
  busy: boolean;
  error: string | null;
  onGuess: (guess: Guess) => void;
  onSeeResults: () => void;
};

export const Play = ({ init, tries, finished, busy, error, onGuess, onSeeResults }: Props) => {
  const last = tries[tries.length - 1];
  const [year, setYear] = useState(last?.guess.year ?? 1950);
  const [pin, setPin] = useState<LatLng | null>(null);
  const [country, setCountry] = useState<string | null>(null);

  const markers: MapMarker[] = tries.map((t) => ({ at: t.guess.location, tone: t.place.heat }));
  const yearDone = yearFound(tries);
  const placeDone = placeFound(tries);
  const placeLocked = placeDone && last ? last.guess.location : null;

  const submit = () => {
    const location = pin ?? placeLocked;
    if (!location) return;
    onGuess({ year, location, country });
    setPin(null);
  };

  return (
    <div className="flex h-full flex-col gap-3 overflow-y-auto p-4">
      <header className="flex items-baseline justify-between">
        <h1 className="text-lg font-bold">
          {GAME_NAME} #{init.puzzleNumber}
        </h1>
        <span className="text-sm text-neutral-500 tabular-nums">
          Try {Math.min(tries.length + 1, MAX_TRIES)} of {MAX_TRIES}
        </span>
      </header>

      <PhotoReveal puzzle={init.puzzle} triesUsed={tries.length} full={finished} />
      {init.puzzle.teaser && <p className="text-sm text-neutral-500">{init.puzzle.teaser}</p>}

      <TryList tries={tries} />

      {finished ? (
        <button className="btn-primary" onClick={onSeeResults}>
          See the answer
        </button>
      ) : (
        <>
          <YearPicker value={year} onChange={setYear} disabled={busy || yearDone} />
          <MapPicker
            value={pin}
            markers={markers}
            disabled={busy || placeDone}
            onChange={(at, c) => {
              setPin(at);
              setCountry(c);
            }}
          />
          {error && <p className="text-sm text-red-600">Couldn't send that guess. Try again.</p>}
          <button className="btn-primary" disabled={busy || (!pin && !placeLocked)} onClick={submit}>
            {busy ? 'Checking…' : pin || placeLocked ? 'Guess' : 'Drop a pin on the map'}
          </button>
        </>
      )}
    </div>
  );
};
