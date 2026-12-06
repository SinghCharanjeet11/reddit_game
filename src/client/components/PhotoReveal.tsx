/**
 * The crop-reveal: the photo scaled around `focus`, zooming out a step per try
 * (transform only, smooth). When the day is over the whole photo "develops" like
 * a print in the tray, and a tap opens it full-screen (double-tap to zoom there).
 */
import { useEffect, useRef, useState, type MouseEvent } from 'react';
import type { PuzzlePrompt } from '../../shared/api';
import { REVEAL_ZOOM } from '../../shared/game';
import { Icon } from './Icon';

type Props = {
  puzzle: PuzzlePrompt;
  /** Tries already used; the zoom steps down with each one. */
  triesUsed: number;
  /** Show the whole photo (day over). */
  full: boolean;
  /** Play the "developing" effect when the full photo appears. */
  develop?: boolean;
  /** Sizing of the frame; defaults to a 4:3 box at full width. */
  className?: string;
  alt?: string;
};

const zoomFor = (triesUsed: number, full: boolean) =>
  full ? 1 : (REVEAL_ZOOM[Math.min(triesUsed, REVEAL_ZOOM.length - 1)] ?? 1);

export const PhotoReveal = ({
  puzzle,
  triesUsed,
  full,
  develop = true,
  className = 'aspect-[4/3] w-full',
  alt = "Today's mystery photo",
}: Props) => {
  const zoom = zoomFor(triesUsed, full);
  const [loaded, setLoaded] = useState(false);
  const [viewer, setViewer] = useState(false);
  const [bump, setBump] = useState(false);
  const prevZoom = useRef(zoom);

  // a little shutter "flash" every time the crop widens
  useEffect(() => {
    if (zoom < prevZoom.current && !full) {
      setBump(true);
      const t = setTimeout(() => setBump(false), 450);
      prevZoom.current = zoom;
      return () => clearTimeout(t);
    }
    prevZoom.current = zoom;
  }, [zoom, full]);

  const origin = `${puzzle.focus.x * 100}% ${puzzle.focus.y * 100}%`;

  return (
    <>
      <div
        className={`print relative overflow-hidden ${full ? 'cursor-zoom-in' : ''} ${className}`}
        onClick={() => full && setViewer(true)}
        role={full ? 'button' : undefined}
        aria-label={full ? 'Open the photo full-screen' : undefined}
      >
        <div className="relative h-full w-full overflow-hidden rounded-[3px] bg-[oklch(20%_0.02_50)]">
          {!loaded && <div className="absolute inset-0 animate-pulse bg-[oklch(30%_0.02_50)]" />}
          {full && (
            // blurred copy behind, so a portrait photo still fills the frame
            <img src={puzzle.image} alt="" aria-hidden className="absolute inset-0 h-full w-full scale-110 object-cover opacity-50 blur-xl" />
          )}
          <img
            key={full ? 'full' : 'crop'}
            src={puzzle.image}
            alt={alt}
            onLoad={() => setLoaded(true)}
            draggable={false}
            className={`relative h-full w-full transition-transform duration-700 ease-out ${full ? 'object-contain' : 'object-cover'} ${
              full && develop ? 'animate-develop' : ''
            } ${loaded ? '' : 'opacity-0'}`}
            style={{ transform: `scale(${zoom})`, transformOrigin: origin }}
          />
          {bump && <div className="pointer-events-none absolute inset-0 animate-flash bg-white" />}
          {!full && (
            <span className="absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-full bg-black/65 px-2 py-0.5 text-[11px] font-semibold text-white tabular-nums">
              <Icon name="search" className="h-3 w-3" /> {zoom.toFixed(1)}×
            </span>
          )}
          {full && (
            <span className="absolute right-2 bottom-2 rounded-full bg-black/55 px-2 py-0.5 text-[11px] text-white backdrop-blur-sm">⤢ tap to enlarge</span>
          )}
        </div>
      </div>
      {viewer && <Viewer src={puzzle.image} alt={alt} onClose={() => setViewer(false)} />}
    </>
  );
};

/** Full-screen photo. Tap to close, double-tap (or double-click) to zoom in on a spot. */
const Viewer = ({ src, alt, onClose }: { src: string; alt: string; onClose: () => void }) => {
  const [zoomAt, setZoomAt] = useState<{ x: number; y: number } | null>(null);
  const lastTap = useRef(0);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const onClick = (e: MouseEvent<HTMLDivElement>) => {
    const now = performance.now();
    if (now - lastTap.current < 300) {
      const r = e.currentTarget.getBoundingClientRect();
      setZoomAt((z) => (z ? null : { x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 }));
      lastTap.current = 0;
      return;
    }
    lastTap.current = now;
    setTimeout(() => {
      if (lastTap.current === now && !zoomAt) onClose();
    }, 310);
  };

  return (
    <div role="dialog" aria-modal aria-label={alt} className="fixed inset-0 z-50 flex animate-fade-up items-center justify-center bg-black/92 p-2" onClick={onClick}>
      <img
        src={src}
        alt={alt}
        className="max-h-full max-w-full object-contain transition-transform duration-300"
        style={zoomAt ? { transform: 'scale(2.5)', transformOrigin: `${zoomAt.x}% ${zoomAt.y}%` } : undefined}
      />
      <button type="button" className="absolute top-3 right-3 grid h-11 w-11 place-items-center rounded-full bg-white/15 text-white" aria-label="Close" onClick={onClose}>
        <Icon name="close" className="h-5 w-5" />
      </button>
    </div>
  );
};
