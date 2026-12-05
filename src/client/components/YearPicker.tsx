/**
 * Year picker: a film strip you drag sideways (with a little momentum), decade ticks,
 * −/+ for single years, keyboard accessible. Years already ruled out by the
 * feedback ("older than 1960, younger than 1890") are shaded on the strip.
 */
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type WheelEvent } from 'react';
import { YEAR_MAX, YEAR_MIN } from '../../shared/game';

type Props = {
  value: number;
  onChange: (year: number) => void;
  disabled?: boolean;
  /** The range still possible after the tries so far (inclusive). */
  bounds?: { min: number; max: number } | null;
  /** The year is found: show it locked. */
  locked?: boolean;
};

const PX_PER_YEAR = 9;
const STRIP_H = 54;
const clamp = (y: number) => Math.min(YEAR_MAX, Math.max(YEAR_MIN, y));

export const YearPicker = ({ value, onChange, disabled = false, bounds = null, locked = false }: Props) => {
  const strip = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  /** Fractional year while dragging, so the strip moves smoothly between whole years. */
  const [live, setLive] = useState<number | null>(null);
  const drag = useRef<{ x: number; year: number; t: number; v: number; moved: boolean } | null>(null);
  const momentum = useRef(0);

  useEffect(() => {
    const el = strip.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => e && setWidth(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => () => cancelAnimationFrame(momentum.current), []);

  const shown = live ?? value;
  const inactive = disabled || locked;

  const set = (y: number) => {
    const next = clamp(Math.round(y));
    if (next !== value) {
      onChange(next);
      if ('vibrate' in navigator && next % 10 === 0) navigator.vibrate?.(4);
    }
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (inactive) return;
    cancelAnimationFrame(momentum.current);
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, year: shown, t: performance.now(), v: 0, moved: false };
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    if (!d.moved && Math.abs(dx) < 4) return;
    d.moved = true;
    const now = performance.now();
    const y = Math.min(YEAR_MAX, Math.max(YEAR_MIN, d.year - dx / PX_PER_YEAR));
    d.v = (y - shown) / Math.max(1, now - d.t); // years per ms
    d.t = now;
    setLive(y);
    set(y);
  };

  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    if (!d.moved) {
      // a tap: jump to the year under the finger
      const r = e.currentTarget.getBoundingClientRect();
      set(shown + (e.clientX - r.left - r.width / 2) / PX_PER_YEAR);
      setLive(null);
      return;
    }
    // glide
    let y = shown;
    let v = d.v * 16;
    const step = () => {
      v *= 0.92;
      y = Math.min(YEAR_MAX, Math.max(YEAR_MIN, y + v));
      if (Math.abs(v) < 0.05 || y === YEAR_MIN || y === YEAR_MAX) {
        set(y);
        setLive(null);
        return;
      }
      setLive(y);
      set(y);
      momentum.current = requestAnimationFrame(step);
    };
    if (Math.abs(v) > 0.1 && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      momentum.current = requestAnimationFrame(step);
    } else {
      setLive(null);
    }
  };

  const onWheel = (e: WheelEvent<HTMLDivElement>) => {
    if (inactive) return;
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    set(value + Math.sign(d) * Math.max(1, Math.round(Math.abs(d) / 40)));
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (inactive) return;
    const step: Record<string, number> = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -10, PageUp: 10 };
    if (e.key in step) set(value + step[e.key]!);
    else if (e.key === 'Home') set(YEAR_MIN);
    else if (e.key === 'End') set(YEAR_MAX);
    else return;
    e.preventDefault();
  };

  // ── strip drawing ─────────────────────────────────────────────────────────
  const offset = width / 2 - (shown - YEAR_MIN) * PX_PER_YEAR;
  const xOf = (y: number) => (y - YEAR_MIN) * PX_PER_YEAR;
  const ticks = [];
  for (let y = YEAR_MIN; y <= YEAR_MAX; y++) {
    const decade = y % 10 === 0;
    const five = y % 5 === 0;
    ticks.push(
      <line
        key={y}
        x1={xOf(y)}
        x2={xOf(y)}
        y1={decade ? 12 : five ? 18 : 21}
        y2={STRIP_H - (decade ? 22 : 24)}
        stroke="oklch(92% 0.02 80)"
        strokeOpacity={decade ? 0.95 : five ? 0.6 : 0.3}
        strokeWidth={decade ? 1.6 : 1}
      />
    );
    if (decade)
      ticks.push(
        <text key={`t${y}`} x={xOf(y)} y={STRIP_H - 10} textAnchor="middle" fontSize={11} fontWeight={600} fill="oklch(92% 0.02 80)" fillOpacity={0.85}>
          {y}
        </text>
      );
  }

  const ruledOut =
    bounds &&
    [
      bounds.min > YEAR_MIN && { from: YEAR_MIN - 2, to: bounds.min - 0.5 },
      bounds.max < YEAR_MAX && { from: bounds.max + 0.5, to: YEAR_MAX + 2 },
    ].filter((r): r is { from: number; to: number } => !!r);

  const outOfRange = bounds !== null && (value < bounds.min || value > bounds.max);

  return (
    <div className={`flex w-full flex-col gap-1.5 ${disabled && !locked ? 'opacity-60' : ''}`}>
      <div className="flex items-center justify-between gap-2">
        <button type="button" className="btn-secondary h-10 w-10 p-0 text-xl" disabled={inactive || value <= YEAR_MIN} onClick={() => set(value - 1)} aria-label="One year earlier">
          −
        </button>
        <div className="flex flex-col items-center leading-none">
          <span className={`title text-4xl tabular-nums ${locked ? 'text-exact' : ''}`}>{value}</span>
          <span className="mt-0.5 h-3.5 text-[11px] text-muted">
            {locked
              ? '✓ Year found'
              : bounds && (bounds.min > YEAR_MIN || bounds.max < YEAR_MAX)
                ? outOfRange
                  ? `⚠ ruled out · try ${bounds.min}–${bounds.max}`
                  : `between ${bounds.min} and ${bounds.max}`
                : 'drag the film'}
          </span>
        </div>
        <button type="button" className="btn-secondary h-10 w-10 p-0 text-xl" disabled={inactive || value >= YEAR_MAX} onClick={() => set(value + 1)} aria-label="One year later">
          +
        </button>
      </div>

      <div
        ref={strip}
        role="slider"
        tabIndex={inactive ? -1 : 0}
        aria-label="Year"
        aria-valuemin={YEAR_MIN}
        aria-valuemax={YEAR_MAX}
        aria-valuenow={value}
        aria-disabled={inactive}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onWheel={onWheel}
        onKeyDown={onKeyDown}
        className={`relative w-full touch-none overflow-hidden rounded-lg select-none ${inactive ? '' : 'cursor-grab active:cursor-grabbing'}`}
        style={{
          height: STRIP_H,
          background: 'oklch(22% 0.02 50)',
          // sprocket holes along both edges
          backgroundImage:
            'repeating-linear-gradient(90deg, transparent 0 6px, oklch(88% 0.02 80 / .55) 6px 12px, transparent 12px 18px), repeating-linear-gradient(90deg, transparent 0 6px, oklch(88% 0.02 80 / .55) 6px 12px, transparent 12px 18px)',
          backgroundSize: '18px 5px, 18px 5px',
          backgroundPosition: `${offset % 18}px 3px, ${offset % 18}px ${STRIP_H - 8}px`,
          backgroundRepeat: 'repeat-x',
        }}
      >
        {width > 0 && (
          <svg width={width} height={STRIP_H} className="absolute inset-0">
            <g transform={`translate(${offset} 0)`}>
              {ruledOut?.map((r, i) => (
                <rect key={i} x={xOf(r.from)} y={10} width={(r.to - r.from) * PX_PER_YEAR} height={STRIP_H - 20} fill="oklch(10% 0.01 50)" fillOpacity={0.72} />
              ))}
              <rect x={xOf(YEAR_MIN) - 400} y={10} width={400} height={STRIP_H - 20} fill="oklch(10% 0.01 50)" />
              <rect x={xOf(YEAR_MAX)} y={10} width={400} height={STRIP_H - 20} fill="oklch(10% 0.01 50)" />
              {ticks}
            </g>
          </svg>
        )}
        {/* the safelight needle */}
        <div className="pointer-events-none absolute inset-y-1.5 left-1/2 w-0.5 -translate-x-1/2 rounded-full bg-accent shadow-[0_0_8px_var(--color-accent)]" />
        <div className="pointer-events-none absolute inset-0" style={{ background: 'linear-gradient(90deg, oklch(22% 0.02 50) 0%, transparent 18%, transparent 82%, oklch(22% 0.02 50) 100%)' }} />
      </div>
    </div>
  );
};
