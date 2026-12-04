/**
 * The Community Colour Dictionary – every past word and the colour the crowd gave it.
 * TODO(Member B): searchable grid, tap a tile to see that day's spread, lovely empty state.
 */
import { useEffect, useState } from 'react';
import type { DictionaryEntry } from '../../shared/api';
import { toCss } from '../../shared/color';
import { api } from '../api/client';

export const Dictionary = ({ onBack }: { onBack: () => void }) => {
  const [entries, setEntries] = useState<DictionaryEntry[] | null>(null);

  useEffect(() => {
    api
      .dictionary()
      .then((r) => setEntries(r.entries))
      .catch(() => setEntries([]));
  }, []);

  return (
    <div className="flex h-full flex-col gap-4 p-6">
      <button className="self-start text-sm text-neutral-500" onClick={onBack}>
        ← Back
      </button>
      <h2 className="text-2xl font-bold">Colour Dictionary</h2>
      {entries === null ? (
        <p className="text-neutral-500">Loading…</p>
      ) : entries.length === 0 ? (
        <p className="text-neutral-500">The crowd hasn't painted anything yet.</p>
      ) : (
        <div className="grid grid-cols-3 gap-3">
          {entries.map((e) => (
            <div key={`${e.dayKey}-${e.word}`} className="flex flex-col gap-1">
              <div className="aspect-square rounded-2xl" style={{ background: toCss(e.color) }} />
              <span className="truncate text-sm font-medium">{e.word}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
