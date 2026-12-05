/**
 * The photo album – every past day, with its answer and how the crowd did.
 * TODO(Member B): grid of thumbnails like a photo album, tap one for the full photo + answer + credit,
 * a lovely empty state ("The album is empty. Today's photo will be the first.").
 */
import { useEffect, useState } from 'react';
import type { ArchiveEntry } from '../../shared/api';
import { api } from '../api/client';

export const Archive = ({ onBack }: { onBack: () => void }) => {
  const [entries, setEntries] = useState<ArchiveEntry[] | null>(null);

  useEffect(() => {
    api
      .archive()
      .then((r) => setEntries(r.entries))
      .catch(() => setEntries([]));
  }, []);

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto p-6">
      <button className="self-start text-sm text-neutral-500" onClick={onBack}>
        ← Back
      </button>
      <h2 className="text-2xl font-bold">Past photos</h2>
      {entries === null ? (
        <p className="text-neutral-500">Loading…</p>
      ) : entries.length === 0 ? (
        <p className="text-neutral-500">The album is empty. Today's photo will be the first.</p>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {entries.map((e) => (
            <figure key={e.dayKey} className="flex flex-col gap-1">
              <img src={e.image} alt={e.answer.title} className="aspect-[4/3] w-full rounded-xl object-cover" />
              <figcaption className="text-sm">
                <b>#{e.puzzleNumber}</b> {e.answer.place}, {e.answer.year}
              </figcaption>
            </figure>
          ))}
        </div>
      )}
    </div>
  );
};
