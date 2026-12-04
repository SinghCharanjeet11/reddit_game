/**
 * End-of-day result card. Judges want ONE clear end screen with a meaningful next step.
 *
 * TODO(Member B):
 *  - beautiful "your palette vs the crowd's palette" card (this is the screenshot people share)
 *  - streak flame, rank, "come back tomorrow" countdown to 00:00 UTC
 *  - share button → api.share() (posts reply under pinned comment), then toast
 *  - secondary: leaderboard, Colour Dictionary, suggest a word, bonus round
 */
import { showToast } from '@devvit/web/client';
import { useState } from 'react';
import type { FinishResponse, InitResponse } from '../../shared/api';
import { GAME_NAME } from '../../shared/game';
import { Swatch } from '../components/CrowdCloud';
import { api } from '../api/client';

type Props = {
  init: InitResponse;
  finish: FinishResponse;
  onOpenDictionary: () => void;
};

export const Results = ({ init, finish, onOpenDictionary }: Props) => {
  const [sharing, setSharing] = useState(false);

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

  return (
    <div className="flex h-full flex-col items-center justify-center gap-5 p-6">
      <h2 className="text-xl font-bold">
        {GAME_NAME} #{init.puzzleNumber}
      </h2>
      <p className="text-5xl font-black tabular-nums">{finish.totalScore}</p>
      <div className="flex flex-col gap-2">
        {finish.results.map((r) => {
          const crowd = finish.crowdMeans[r.index];
          return (
            <div key={r.index} className="flex items-center gap-3">
              <span className="w-28 truncate text-sm">{init.words[r.index]?.word}</span>
              <Swatch label="You" color={r.color} />
              {crowd && <Swatch label="Crowd" color={crowd} />}
            </div>
          );
        })}
      </div>
      <p className="text-sm text-neutral-500">
        🔥 {finish.stats.streak} day streak{finish.rank ? ` · #${finish.rank} today` : ''}
      </p>
      <div className="flex gap-3">
        <button className="btn-primary" disabled={sharing} onClick={() => void share()}>
          Share my palette
        </button>
        <button className="btn-secondary" onClick={onOpenDictionary}>
          Colour Dictionary
        </button>
      </div>
    </div>
  );
};
