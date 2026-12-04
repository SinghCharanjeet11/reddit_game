/** One word, one colour. Keep this screen focused: word, picker, submit – nothing else. */
import { useState } from 'react';
import type { PromptWord } from '../../shared/api';
import type { Oklch } from '../../shared/color';
import { WORDS_PER_DAY } from '../../shared/game';
import { ColorPicker } from '../components/ColorPicker';

type Props = {
  word: PromptWord;
  busy: boolean;
  onSubmit: (color: Oklch) => void;
};

const START: Oklch = { l: 0.7, c: 0.15, h: 200 };

export const Play = ({ word, busy, onSubmit }: Props) => {
  const [color, setColor] = useState<Oklch>(START);
  return (
    <div className="flex h-full flex-col items-center justify-center gap-6 p-6">
      <p className="text-sm text-neutral-500">
        Word {word.index + 1} / {WORDS_PER_DAY}
      </p>
      <h2 className="text-center text-4xl font-bold">{word.word}</h2>
      <ColorPicker value={color} onChange={setColor} />
      <button className="btn-primary" disabled={busy} onClick={() => onSubmit(color)}>
        {busy ? 'Asking the crowd…' : 'Lock it in'}
      </button>
    </div>
  );
};
