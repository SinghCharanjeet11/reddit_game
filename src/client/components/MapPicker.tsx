/**
 * World map: tap a country to drop a pin. Drag to pan, pinch / double-tap / wheel / +− to zoom.
 * Country shapes come from ../map/countries (loaded lazily, nothing fetched from outside Reddit).
 * Sends the tapped country's ISO alpha-2 code so the server can say "right country ✓".
 *
 * Markers are drawn in screen space, so pins stay the same size at any zoom.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent, type WheelEvent } from 'react';
import type { Compass, LatLng } from '../../shared/api';
import { Icon } from './Icon';
import { preloadMap, type Geo } from '../map/load';


export type MapMarker = {
  at: LatLng;
  tone: 'pin' | 'cold' | 'cool' | 'warm' | 'hot' | 'exact' | 'answer' | 'crowd';
  /** Small number drawn on the pin (e.g. the try number). */
  label?: string;
  /** Which way the answer is from this pin. */
  arrow?: Compass | null;
};

type Props = {
  value: LatLng | null;
  onChange?: (at: LatLng, country: string | null) => void;
  markers?: MapMarker[];
  disabled?: boolean;
  /** Sizing of the map box; defaults to a 2:1 box at full width. */
  className?: string;
  /** Zoom towards this point when the map first loads (e.g. the answer on the results screen). */
  focus?: LatLng | null;
};

const TONE_FILL: Record<MapMarker['tone'], string> = {
  pin: 'var(--color-map-pin)',
  cold: 'var(--color-cold)',
  cool: 'var(--color-cool)',
  warm: 'var(--color-warm)',
  hot: 'var(--color-hot)',
  exact: 'var(--color-exact)',
  answer: 'var(--color-accent)',
  crowd: 'var(--color-map-crowd)',
};

/** Cartoon-atlas pastels; each country keeps its colour (picked from its name). */
const LAND = ['#f6e7b4', '#bfe3a5', '#f7c59f', '#d9c5ef', '#a8dcc8', '#f4d58d'];
const landFill = (name: string) => {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return LAND[h % LAND.length]!;
};

const ARROW_DEG: Record<Compass, number> = { N: 0, NE: 45, E: 90, SE: 135, S: 180, SW: 225, W: 270, NW: 315 };

const MAX_ZOOM = 60;
const TAP_SLOP_PX = 8;
const DOUBLE_TAP_MS = 320;

type View = { k: number; x: number; y: number };

export const MapPicker = ({
  value,
  onChange,
  markers = [],
  disabled = false,
  className = 'aspect-[2/1] w-full',
  focus = null,
}: Props) => {
  const box = useRef<HTMLDivElement>(null);
  const [geo, setGeo] = useState<Geo | null>(null);
  /** Download attempts so far; bumping it retries. */
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);
  const [size, setSize] = useState({ w: 0, h: 0 });
  /** null until the player pans or zooms: until then the map shows the fitted world (or `focus`). */
  const [userView, setUserView] = useState<View | null>(null);

  useEffect(() => {
    let alive = true;
    let retry: ReturnType<typeof setTimeout> | undefined;
    preloadMap().then(
      (g) => alive && setGeo(g),
      () => {
        if (!alive) return;
        // try once more by itself (a hiccup on a phone connection), then offer a button
        if (attempt === 0) retry = setTimeout(() => setAttempt(1), 1200);
        else setFailed(true);
      }
    );
    return () => {
      alive = false;
      clearTimeout(retry);
    };
  }, [attempt]);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      if (e) setSize({ w: e.contentRect.width, h: e.contentRect.height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  /** Zoom at which the whole world fits the box. */
  const fitK = geo && size.w ? Math.min(size.w / geo.MAP_W, size.h / geo.MAP_H) : 1;

  const clampView = useCallback(
    (v: View): View => {
      if (!geo || !size.w) return v;
      const k = Math.min(fitK * MAX_ZOOM, Math.max(fitK, v.k));
      const w = geo.MAP_W * k;
      const h = geo.MAP_H * k;
      // centre the map when it is smaller than the box, otherwise keep the box covered
      const x = w <= size.w ? (size.w - w) / 2 : Math.min(0, Math.max(size.w - w, v.x));
      const y = h <= size.h ? (size.h - h) / 2 : Math.min(0, Math.max(size.h - h, v.y));
      return { k, x, y };
    },
    [geo, size, fitK]
  );

  /** The starting view: the whole world, or zoomed towards `focus`. */
  const base = useMemo((): View => {
    if (!geo || !size.w) return { k: 1, x: 0, y: 0 };
    const p = focus && geo.projection([focus.lng, focus.lat]);
    if (p) {
      const k = fitK * 2;
      return { k, x: size.w / 2 - p[0] * k, y: size.h / 2 - p[1] * k };
    }
    return { k: fitK, x: 0, y: 0 };
  }, [geo, size, fitK, focus]);

  const view = clampView(userView ?? base);

  /** Change the view from the latest one (safe inside gesture handlers). */
  const move = useCallback(
    (fn: (v: View) => View) => setUserView((v) => clampView(fn(clampView(v ?? base)))),
    [clampView, base]
  );

  const zoomAt = useCallback(
    (factor: number, sx: number, sy: number) =>
      move((v) => {
        const k = Math.min(fitK * MAX_ZOOM, Math.max(fitK, v.k * factor));
        const f = k / v.k;
        return { k, x: sx - (sx - v.x) * f, y: sy - (sy - v.y) * f };
      }),
    [fitK, move]
  );

  // ── gestures ──────────────────────────────────────────────────────────────
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<{ moved: boolean; startX: number; startY: number; pinchDist: number }>({
    moved: false,
    startX: 0,
    startY: 0,
    pinchDist: 0,
  });
  const lastTap = useRef<{ t: number; x: number; y: number }>({ t: 0, x: 0, y: 0 });

  const local = (e: PointerEvent | WheelEvent) => {
    const r = box.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = local(e);
    pointers.current.set(e.pointerId, p);
    if (pointers.current.size === 1) {
      gesture.current = { moved: false, startX: p.x, startY: p.y, pinchDist: 0 };
    } else if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()] as [{ x: number; y: number }, { x: number; y: number }];
      gesture.current.pinchDist = Math.hypot(a.x - b.x, a.y - b.y);
      gesture.current.moved = true;
    }
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    const p = local(e);
    pointers.current.set(e.pointerId, p);
    const g = gesture.current;

    if (pointers.current.size >= 2) {
      const [a, b] = [...pointers.current.values()] as [{ x: number; y: number }, { x: number; y: number }];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (g.pinchDist > 0) zoomAt(dist / g.pinchDist, (a.x + b.x) / 2, (a.y + b.y) / 2);
      g.pinchDist = dist;
      // pan by half the movement of this finger (the midpoint's movement)
      move((v) => ({ ...v, x: v.x + (p.x - prev.x) / 2, y: v.y + (p.y - prev.y) / 2 }));
      return;
    }
    if (!g.moved && Math.hypot(p.x - g.startX, p.y - g.startY) > TAP_SLOP_PX) g.moved = true;
    if (g.moved) move((v) => ({ ...v, x: v.x + p.x - prev.x, y: v.y + p.y - prev.y }));
  };

  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (!pointers.current.has(e.pointerId)) return;
    const p = local(e);
    pointers.current.delete(e.pointerId);
    if (pointers.current.size > 0 || gesture.current.moved) return;

    const now = e.timeStamp;
    const prev = lastTap.current;
    const isDouble = now - prev.t < DOUBLE_TAP_MS && Math.hypot(p.x - prev.x, p.y - prev.y) < 30;
    lastTap.current = isDouble ? { t: 0, x: 0, y: 0 } : { t: now, x: p.x, y: p.y };
    if (isDouble) {
      zoomAt(2.5, p.x, p.y);
      return;
    }
    drop(p.x, p.y);
  };

  const onPointerCancel = (e: PointerEvent<HTMLDivElement>) => {
    pointers.current.delete(e.pointerId);
  };

  const onWheel = (e: WheelEvent<HTMLDivElement>) => {
    const p = local(e);
    zoomAt(Math.exp(-e.deltaY * 0.0025), p.x, p.y);
  };

  const drop = (sx: number, sy: number) => {
    if (disabled || !onChange || !geo) return;
    const ll = geo.projection.invert?.([(sx - view.x) / view.k, (sy - view.y) / view.k]);
    if (!ll || !Number.isFinite(ll[0]) || !Number.isFinite(ll[1])) return;
    const [lng, lat] = ll;
    if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return;
    // ignore taps outside the globe's outline
    const back = geo.projection([lng, lat]);
    if (!back || Math.hypot(back[0] * view.k + view.x - sx, back[1] * view.k + view.y - sy) > 2) return;
    onChange({ lat, lng }, geo.countryAt(lng, lat)?.code ?? null);
  };

  // ── drawing ───────────────────────────────────────────────────────────────
  const selected = useMemo(() => (geo && value ? geo.countryAt(value.lng, value.lat) : null), [geo, value]);

  /** The world, cartoon-atlas style: shallow-water rim, a drop shadow, pastel countries, ink outlines. */
  const land = useMemo(
    () =>
      geo && (
        <>
          <path d={geo.SPHERE_D} fill="var(--color-ocean)" />
          <path d={geo.SPHERE_D} fill="url(#waves)" />
          <path d={geo.GRATICULE_D} fill="none" stroke="#ffffff" strokeOpacity={0.18} strokeDasharray="2 3" vectorEffect="non-scaling-stroke" strokeWidth={0.75} />
          {/* shallow water around every coast */}
          <g fill="none" stroke="var(--color-shore)" strokeWidth={7} strokeLinejoin="round" vectorEffect="non-scaling-stroke">
            {geo.COUNTRIES.map((c, i) => (
              <path key={i} d={c.d} vectorEffect="non-scaling-stroke" />
            ))}
          </g>
          {/* a soft offset shadow makes the land sit on the sea like a cut-out */}
          <g fill="var(--color-map-shadow)" transform="translate(1.2 2)">
            {geo.COUNTRIES.map((c, i) => (
              <path key={i} d={c.d} />
            ))}
          </g>
          <g stroke="var(--color-map-ink)" strokeWidth={1.4} strokeLinejoin="round">
            {geo.COUNTRIES.map((c, i) => (
              <path key={i} d={c.d} fill={c === selected ? 'var(--color-accent)' : landFill(c.name)} vectorEffect="non-scaling-stroke" />
            ))}
          </g>
        </>
      ),
    [geo, selected]
  );

  const toScreen = (at: LatLng) => {
    const p = geo?.projection([at.lng, at.lat]);
    return p ? { x: p[0] * view.k + view.x, y: p[1] * view.k + view.y } : null;
  };

  /** Country names once zoomed in enough for them to help: only where the name fits, and never on top of a pin. */
  const pinSpots = [...markers.filter((m) => m.tone !== 'crowd').map((m) => m.at), ...(value ? [value] : [])].flatMap((at) => {
    const p = geo?.projection([at.lng, at.lat]);
    return p ? [{ x: p[0] * view.k + view.x, y: p[1] * view.k + view.y }] : [];
  });
  const clearOfPins = (x: number, y: number, name: string) =>
    pinSpots.every((p) => Math.abs(p.x - x) > name.length * 3.2 + 12 || Math.abs(p.y - y) > 16);
  const labels =
    geo && view.k >= fitK * 1.6
      ? geo.COUNTRIES.filter((c) => c.width * view.k >= Math.max(46, c.name.length * 6.2)).flatMap((c) => {
          const x = c.label[0] * view.k + view.x;
          const y = c.label[1] * view.k + view.y;
          return x > -40 && x < size.w + 40 && y > -10 && y < size.h + 10 && clearOfPins(x, y, c.name) ? [{ name: c.name, x, y }] : [];
        })
      : [];

  const crowd = markers.filter((m) => m.tone === 'crowd');
  const pins: MapMarker[] = [...markers.filter((m) => m.tone !== 'crowd'), ...(value ? [{ at: value, tone: 'pin' as const }] : [])];

  return (
    <div
      ref={box}
      role="application"
      aria-label={onChange ? 'World map: tap to drop a pin, drag to move, pinch to zoom' : 'World map'}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      onWheel={onWheel}
      className={`relative touch-none overflow-hidden rounded-xl border-2 border-map-ink bg-ocean select-none ${
        onChange && !disabled ? 'cursor-crosshair' : 'cursor-grab'
      } ${className}`}
    >
      {size.w > 0 && (
        <svg width={size.w} height={size.h} className="absolute inset-0 block">
          <defs>
            <pattern id="waves" width="34" height="22" patternUnits="userSpaceOnUse">
              <path d="M3 8q3-3 6 0t6 0M20 18q3-3 6 0t6 0" fill="none" stroke="var(--color-wave)" strokeWidth={1.1} strokeLinecap="round" />
            </pattern>
            <filter id="crowd-blur" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="5" />
            </filter>
          </defs>
          <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>{land}</g>

          {labels.length > 0 && (
            <g className="pointer-events-none font-display" fontSize={10} fontWeight={600} textAnchor="middle" fill="var(--color-map-ink)" fillOpacity={0.85}>
              {labels.map((l) => (
                <text key={l.name} x={l.x} y={l.y} dy="0.35em" stroke="#ffffff" strokeOpacity={0.85} strokeWidth={3} strokeLinejoin="round" paintOrder="stroke">
                  {l.name}
                </text>
              ))}
            </g>
          )}

          {crowd.length > 0 && (
            <g filter="url(#crowd-blur)" style={{ mixBlendMode: 'multiply' }}>
              {crowd.map((m, i) => {
                const s = toScreen(m.at);
                return s && <circle key={i} cx={s.x} cy={s.y} r={7} fill={TONE_FILL.crowd} fillOpacity={0.45} />;
              })}
            </g>
          )}

          {pins.map((m, i) => {
            const s = toScreen(m.at);
            if (!s) return null;
            return (
              <g key={`${m.tone}-${i}`} transform={`translate(${s.x} ${s.y})`}>
                <g className="animate-pop" style={{ transformOrigin: '0 0' }}>
                  {m.arrow && (
                    <path
                      d="M0 -19 L5 -11 L-5 -11 Z"
                      fill="var(--color-map-ink)"
                      stroke="#ffffff"
                      strokeWidth={1}
                      transform={`rotate(${ARROW_DEG[m.arrow]})`}
                    />
                  )}
                  {m.tone === 'pin' ? (
                    <>
                      <ellipse cy={0.5} rx={4.5} ry={1.6} fill="var(--color-map-ink)" opacity={0.35} />
                      <path d="M0 0 C-2 -7 -9 -10 -9 -17 A9 9 0 1 1 9 -17 C9 -10 2 -7 0 0 Z" fill={TONE_FILL.pin} stroke="var(--color-map-ink)" strokeWidth={1.6} strokeLinejoin="round" />
                      <circle cy={-17} r={3.4} fill="#ffffff" stroke="var(--color-map-ink)" strokeWidth={1.2} />
                    </>
                  ) : m.tone === 'answer' ? (
                    <>
                      <circle r={11} fill="none" stroke="var(--color-accent)" strokeWidth={2} className="motion-safe:animate-ping" style={{ transformOrigin: '0 0' }} />
                      <path d="M0 -10 L2.9 -3.3 L10 -3.1 L4.4 1.5 L6.2 8.8 L0 4.8 L-6.2 8.8 L-4.4 1.5 L-10 -3.1 L-2.9 -3.3 Z" fill="var(--color-accent)" stroke="var(--color-map-ink)" strokeWidth={1.6} strokeLinejoin="round" />
                    </>
                  ) : (
                    <>
                      <circle r={m.label ? 8.5 : 6} fill={TONE_FILL[m.tone]} stroke="var(--color-map-ink)" strokeWidth={1.6} />
                      {m.label && (
                        <text textAnchor="middle" dy="0.35em" fontSize={9} fontWeight={700} fill="oklch(20% 0.02 50)">
                          {m.label}
                        </text>
                      )}
                    </>
                  )}
                </g>
              </g>
            );
          })}
        </svg>
      )}

      {!geo &&
        (failed ? (
          <span className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-sm font-semibold text-[#173447]">
            Couldn’t load the map.
            <button
              type="button"
              className="btn-secondary min-h-10 px-4"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => {
                setFailed(false);
                setAttempt((a) => a + 1);
              }}
            >
              Try again
            </button>
          </span>
        ) : (
          <span className="absolute inset-0 grid place-items-center text-sm font-semibold text-[#173447]">Unfolding the map…</span>
        ))}

      {selected && onChange && !disabled && (
        <span className="pointer-events-none absolute top-1.5 left-1.5 inline-flex max-w-[60%] items-center gap-1 truncate rounded-full border-2 border-map-ink bg-[#fff8e6] px-2 py-0.5 text-xs font-bold text-map-ink shadow-[0_2px_0_rgb(0_0_0/0.25)]">
          <Icon name="pin" className="h-3.5 w-3.5 text-map-pin" /> {selected.name}
        </span>
      )}

      <div className="absolute right-1.5 bottom-1.5 flex flex-col overflow-hidden rounded-lg border-2 border-map-ink bg-[#fff8e6] text-map-ink shadow-[0_2px_0_rgb(0_0_0/0.25)]">
        <button type="button" aria-label="Zoom in" className="h-8 w-8 text-lg leading-none font-bold active:bg-[#f2e2b8]" onClick={() => zoomAt(2, size.w / 2, size.h / 2)}>
          +
        </button>
        <button type="button" aria-label="Zoom out" className="h-8 w-8 border-t-2 border-map-ink text-lg leading-none font-bold active:bg-[#f2e2b8]" onClick={() => zoomAt(0.5, size.w / 2, size.h / 2)}>
          −
        </button>
      </div>
    </div>
  );
};
