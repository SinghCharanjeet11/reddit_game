/**
 * PLACEHOLDER world map – a flat lat/lng grid you can tap to drop a pin.
 * It already converts taps to real coordinates, so the whole game loop works.
 *
 * TODO(Member B): replace with the real thing:
 *  - real country shapes. Suggested: the `world-atlas` TopoJSON (Natural Earth, public domain data)
 *    drawn with `d3-geo` + `topojson-client` (all ISC-licensed), as SVG – no map tiles,
 *    nothing loaded from outside Reddit.
 *  - send `country` (ISO 3166-1 alpha-2) of the tapped shape so the server can say "right country ✓"
 *  - pinch/double-tap zoom and pan on phones; the pin must be placeable within ~10 km
 *  - show previous tries as pins coloured by heat, with the compass arrow
 * Keep the same props so the Play and Results screens don't change.
 */
import type { PointerEvent } from 'react';
import type { LatLng } from '../../shared/api';

export type MapMarker = { at: LatLng; tone: 'pin' | 'cold' | 'cool' | 'warm' | 'hot' | 'exact' | 'answer' | 'crowd' };

type Props = {
  value: LatLng | null;
  onChange?: (at: LatLng, country: string | null) => void;
  markers?: MapMarker[];
  disabled?: boolean;
};

const TONE: Record<MapMarker['tone'], string> = {
  pin: 'bg-black dark:bg-white',
  cold: 'bg-red-600',
  cool: 'bg-orange-500',
  warm: 'bg-yellow-400',
  hot: 'bg-green-500',
  exact: 'bg-green-700',
  answer: 'bg-blue-600 ring-2 ring-white',
  crowd: 'bg-fuchsia-500/50',
};

// Equirectangular: x = (lng + 180) / 360, y = (90 - lat) / 180
const toXY = ({ lat, lng }: LatLng) => ({ x: ((lng + 180) / 360) * 100, y: ((90 - lat) / 180) * 100 });

export const MapPicker = ({ value, onChange, markers = [], disabled = false }: Props) => {
  const tap = (e: PointerEvent<HTMLDivElement>) => {
    if (disabled || !onChange) return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    onChange({ lat: 90 - y * 180, lng: x * 360 - 180 }, null);
  };

  const all: MapMarker[] = value ? [...markers, { at: value, tone: 'pin' }] : markers;

  return (
    <div
      role="application"
      aria-label="World map: tap to drop a pin"
      onPointerDown={tap}
      className="relative aspect-[2/1] w-full cursor-crosshair touch-none overflow-hidden rounded-2xl bg-sky-100 dark:bg-sky-950"
      style={{
        backgroundImage:
          'linear-gradient(to right, rgb(0 0 0 / .08) 1px, transparent 1px), linear-gradient(to bottom, rgb(0 0 0 / .08) 1px, transparent 1px)',
        backgroundSize: `${100 / 12}% ${100 / 6}%`,
      }}
    >
      {all.map((m, i) => {
        const { x, y } = toXY(m.at);
        const size = m.tone === 'crowd' ? 'h-1.5 w-1.5' : 'h-3 w-3';
        return (
          <span
            key={i}
            className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full ${size} ${TONE[m.tone]}`}
            style={{ left: `${x}%`, top: `${y}%` }}
          />
        );
      })}
      <span className="pointer-events-none absolute bottom-1 left-2 text-xs text-neutral-500">placeholder map</span>
    </div>
  );
};
