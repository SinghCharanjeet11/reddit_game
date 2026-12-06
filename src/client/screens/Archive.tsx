/**
 * The photo album: every past day, with its answer and how the crowd did.
 * Prints pinned to album pages; tap one for the full photo, answer and credit.
 */
import { navigateTo } from '@devvit/web/client';
import { useEffect, useState } from 'react';
import type { ArchiveEntry } from '../../shared/api';
import { api } from '../api/client';
import { Icon } from '../components/Icon';

const fmtDay = (day: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' });

export const Archive = ({ onBack }: { onBack: () => void }) => {
  const [entries, setEntries] = useState<ArchiveEntry[] | null>(null);
  const [open, setOpen] = useState<ArchiveEntry | null>(null);

  useEffect(() => {
    api
      .archive()
      .then((r) => setEntries(r.entries))
      .catch(() => setEntries([]));
  }, []);

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto flex max-w-xl flex-col gap-4 p-3 pb-8">
        <header className="flex items-center gap-2">
          <button type="button" className="btn-ghost -ml-2" onClick={onBack}>
            <Icon name="arrowLeft" /> Back
          </button>
          <h1 className="title text-xl">The album</h1>
        </header>

        {entries === null ? (
          <div className="grid grid-cols-2 gap-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="print aspect-[4/5] animate-pulse" />
            ))}
          </div>
        ) : entries.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-16 text-center">
            <div className="print grid h-24 w-32 rotate-[-4deg] place-items-center text-muted">
              <Icon name="camera" className="h-9 w-9" />
            </div>
            <p className="title text-xl">The album is empty</p>
            <p className="max-w-xs text-sm text-muted">Today's photo will be the first one in it. Come back tomorrow!</p>
          </div>
        ) : (
          <ul className="grid grid-cols-2 gap-x-4 gap-y-5">
            {entries.map((e, i) => (
              <li key={e.dayKey} className="animate-fade-up" style={{ animationDelay: `${i * 60}ms` }}>
                <button
                  type="button"
                  onClick={() => setOpen(e)}
                  className="print flex w-full flex-col gap-1.5 pb-2 text-left transition active:scale-[0.98]"
                  style={{ transform: `rotate(${i % 2 ? 1.2 : -1.2}deg)` }}
                >
                  <img src={e.image} alt={e.answer.title} loading="lazy" className="aspect-[4/3] w-full rounded-xl object-cover sepia-[0.15]" />
                  <span className="flex items-baseline justify-between px-1">
                    <b className="title text-base">{e.answer.year}</b>
                    <span className="text-[11px] text-muted">#{e.puzzleNumber}</span>
                  </span>
                  <span className="truncate px-1 text-xs text-muted">{e.answer.place}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {open && (
        <div className="fixed inset-0 z-40 flex items-end bg-black/50" onClick={() => setOpen(null)}>
          <div
            role="dialog"
            aria-label={open.answer.title}
            className="mx-auto flex max-h-[92%] w-full max-w-xl animate-fade-up flex-col gap-3 overflow-y-auto rounded-t-2xl bg-paper p-4"
            onClick={(ev) => ev.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span className="label">
                #{open.puzzleNumber} · {fmtDay(open.dayKey)}
              </span>
              <button type="button" className="btn-ghost" onClick={() => setOpen(null)} aria-label="Close">
                <Icon name="close" className="h-5 w-5" />
              </button>
            </div>
            <div className="print">
              <img src={open.image} alt={open.answer.title} className="max-h-[50vh] w-full rounded-xl object-contain" />
            </div>
            <div className="flex items-end justify-between gap-3">
              <div className="min-w-0">
                <p className="title text-xl leading-tight">{open.answer.place}</p>
                <p className="text-sm">{open.answer.title}</p>
              </div>
              <p className="title shrink-0 rotate-[-3deg] text-3xl rounded-xl border-2 border-ink bg-accent px-2.5 py-0.5 text-ink shadow-[0_3px_0_var(--color-ink)]">{open.answer.year}</p>
            </div>
            <p className="text-xs text-muted">
              <Icon name="camera" className="mr-1 inline h-3.5 w-3.5 align-[-2px]" />
              {open.answer.credit} ·{' '}
              <button type="button" className="underline underline-offset-2" onClick={() => navigateTo(open.answer.sourceUrl)}>
                source
              </button>
            </p>
            <p className="inline-flex items-center gap-1.5 text-sm text-muted">
              <Icon name="users" /> {open.players.toLocaleString()} players · average score {Math.round(open.averageScore)}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
