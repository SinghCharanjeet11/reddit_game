/** After each pick: how close were you to everyone else? */
import type { PickResponse, PromptWord } from '../../shared/api';
import { WORDS_PER_DAY } from '../../shared/game';
import { CrowdCloud } from '../components/CrowdCloud';

type Props = {
  word: PromptWord;
  pick: PickResponse;
  busy: boolean;
  onNext: () => void;
};

export const Reveal = ({ word, pick, busy, onNext }: Props) => (
  <div className="flex h-full flex-col items-center justify-center gap-6 p-6">
    <h2 className="text-2xl font-bold">{word.word}</h2>
    <CrowdCloud crowd={pick.crowd} mine={pick.result.color} />
    <p className="text-5xl font-black tabular-nums">{pick.result.score}</p>
    <button className="btn-primary" disabled={busy} onClick={onNext}>
      {word.index + 1 >= WORDS_PER_DAY ? 'See my palette' : 'Next word'}
    </button>
  </div>
);
