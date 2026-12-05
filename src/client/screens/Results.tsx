/**
 * End-of-day screen. Judges want ONE clear end screen with a meaningful next step.
 *
 * TODO(Member B):
 *  - the full photo, its title, year, place, and the credit line (credit is REQUIRED on screen)
 *  - score breakdown: year · place · bonus, counting up
 *  - crowd map: everyone's first pins as a heat map + your tries + the answer pin
 *  - crowd years: histogram with the answer marked
 *  - "You beat 72% of players", streak flame, rank, countdown to the next photo (00:00 UTC)
 *  - share button → api.share() (posts the emoji grid under the pinned comment), then toast
 *  - secondary: leaderboard sheet, photo archive
 */
import { showToast } from '@devvit/web/client';
import { useState } from 'react';
import type { DaySummary, InitResponse, TryResult } from '../../shared/api';
import { GAME_NAME, MAX_TRIES, MIN_CROWD_FOR_CONFIDENCE } from '../../shared/game';
import { api } from '../api/client';
import { MapPicker, type MapMarker } from '../components/MapPicker';
import { PhotoReveal } from '../components/PhotoReveal';

type Props = {
  init: InitResponse;
  tries: TryResult[];
  summary: DaySummary;
  onOpenArchive: () => void;
};

export const Results = ({ init, tries, summary, onOpenArchive }: Props) => {
  const [sharing, setSharing] = useState(false);
  const { answer, score, crowd } = summary;

  const share = async () => {
    setSharing(true);
    try {
      await api.share();
      showToast('Shared to the comments!');
    } catch {
      showToast('Could not share right now');
    } finally {
      setSharing(false);
    }
  };

  const markers: MapMarker[] = [
    ...crowd.pins.map((at): MapMarker => ({ at, tone: 'crowd' })),
    ...tries.map((t): MapMarker => ({ at: t.guess.location, tone: t.place.heat })),
    { at: answer.location, tone: 'answer' },
  ];

  return (
    <div className="flex h-full flex-col gap-3 overflow-y-auto p-4">
      <h1 className="text-lg font-bold">
        {GAME_NAME} #{init.puzzleNumber} · {summary.solved ? `${tries.length}/${MAX_TRIES}` : `X/${MAX_TRIES}`}
      </h1>
      <PhotoReveal puzzle={init.puzzle} triesUsed={tries.length} full />
      <div>
        <p className="text-xl font-bold">
          {answer.place}, {answer.year}
        </p>
        <p className="text-sm">{answer.title}</p>
        <p className="text-xs text-neutral-500">{answer.credit}</p>
      </div>

      <p className="text-4xl font-black tabular-nums">{score.total}</p>
      <p className="text-sm text-neutral-500">
        Year {score.year} · Place {score.place} · Bonus {score.bonus}
      </p>

      <MapPicker value={null} markers={markers} />
      <p className="text-sm text-neutral-500">
        {crowd.players < MIN_CROWD_FOR_CONFIDENCE
          ? 'The crowd is still forming.'
          : `${crowd.players.toLocaleString()} players${crowd.percentile !== null ? ` · you beat ${crowd.percentile}%` : ''}`}
        {` · 🔥 ${summary.stats.streak} day streak`}
        {summary.rank ? ` · #${summary.rank} today` : ''}
      </p>
      <pre className="text-lg leading-tight">{summary.grid}</pre>

      <div className="flex flex-wrap gap-3">
        <button className="btn-primary" disabled={sharing} onClick={() => void share()}>
          Share my grid
        </button>
        <button className="btn-secondary" onClick={onOpenArchive}>
          Past photos
        </button>
      </div>
    </div>
  );
};
