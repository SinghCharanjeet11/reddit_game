/**
 * Year picker: three wheels like a phone's timer (century · decade · year).
 * Flick a wheel and it snaps to a digit; it curves away like a drum at the edges.
 * Digits that would give a year already ruled out by the feedback are dimmed, and
 * an impossible combination (e.g. 2090) settles back to the nearest valid year.
 * Keyboard: Tab to a wheel, ↑/↓ to turn it. Screen readers get a spinbutton per wheel.
 */
import { useEffect, useLayoutEffect, useRef, type KeyboardEvent } from 'react';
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

const ITEM = 30; // px per row (5 rows + hint fit the 176px panel)
const VISIBLE = 5; // rows visible (odd: one in the middle)
const CENTURIES = [18, 19, 20];
const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
const clamp = (y: number) => Math.min(YEAR_MAX, Math.max(YEAR_MIN, y));

export const YearPicker = ({ value, onChange, disabled = false, bounds = null, locked = false }: Props) => {
  const lo = Math.max(YEAR_MIN, bounds?.min ?? YEAR_MIN);
  const hi = Math.min(YEAR_MAX, bounds?.max ?? YEAR_MAX);
  const c = Math.floor(value / 100) - CENTURIES[0]!;
  const d = Math.floor(value / 10) % 10;
  const u = value % 10;
  const compose = (ci: number, di: number, ui: number) => (CENTURIES[ci]! * 100 + di * 10 + ui);
  const set = (ci: number, di: number, ui: number) => {
    const next = clamp(compose(ci, di, ui));
    if (next !== value) onChange(next);
  };
  /** Does any year in [from, to] fall inside the open range? */
  const open = (from: number, to: number) => to >= lo && from <= hi;

  if (locked) {
    return (
      <div className="flex flex-col items-center gap-1" aria-live="polite">
        <span className="label text-exact">Year found</span>
        <span className="font-display text-5xl font-semibold text-ink tabular-nums">{value}</span>
      </div>
    );
  }

  const narrowed = lo > YEAR_MIN || hi < YEAR_MAX;
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative flex items-stretch justify-center gap-0.5 px-5" style={{ height: ITEM * VISIBLE }}>
        {/* the selection band */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 rounded-xl bg-raised ring-1 ring-white/6"
          style={{ height: ITEM + 6 }}
        />
        <Wheel
          label="Century"
          items={CENTURIES.map(String)}
          index={c}
          dim={(i) => !open(compose(i, 0, 0), compose(i, 9, 9))}
          onIndex={(i) => set(i, d, u)}
          disabled={disabled}
          width={48}
        />
        <Wheel
          label="Decade"
          items={DIGITS.map(String)}
          index={d}
          dim={(i) => !open(compose(c, i, 0), compose(c, i, 9))}
          onIndex={(i) => set(c, i, u)}
          disabled={disabled}
          width={26}
        />
        <Wheel
          label="Year"
          items={DIGITS.map(String)}
          index={u}
          dim={(i) => !open(compose(c, d, i), compose(c, d, i))}
          onIndex={(i) => set(c, d, i)}
          disabled={disabled}
          width={26}
        />
        {/* fade the rows above and below into the background */}
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[38%] bg-gradient-to-b from-paper to-transparent" />
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-[38%] bg-gradient-to-t from-paper to-transparent" />
      </div>
      <p className="text-xs text-muted" aria-live="polite">
        {narrowed ? (
          <>
            Somewhere between <b className="text-ink tabular-nums">{lo}</b> and <b className="text-ink tabular-nums">{hi}</b>
          </>
        ) : (
          'Spin the wheels: century · decade · year'
        )}
      </p>
    </div>
  );
};

type WheelProps = {
  label: string;
  items: string[];
  index: number;
  onIndex: (i: number) => void;
  dim: (i: number) => boolean;
  disabled: boolean;
  width: number;
};

const Wheel = ({ label, items, index, onIndex, dim, disabled, width }: WheelProps) => {
  const ref = useRef<HTMLDivElement>(null);
  const frame = useRef(0);
  const settle = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shown = useRef(index);
  const mounted = useRef(false);
  const onIndexRef = useRef(onIndex);
  useLayoutEffect(() => {
    onIndexRef.current = onIndex;
  });

  /** Curve each row like a drum, based on its distance from the middle. */
  const paint = () => {
    const el = ref.current;
    if (!el) return;
    const pos = el.scrollTop / ITEM;
    Array.from(el.children).forEach((child, i) => {
      const off = i - pos;
      const a = Math.min(Math.abs(off), 2.6);
      const row = child as HTMLElement;
      row.style.transform = `perspective(260px) rotateX(${Math.max(-75, Math.min(75, -off * 24))}deg) scale(${1 - a * 0.07})`;
      row.style.opacity = String(Math.max(0.12, 1 - a * 0.34));
    });
  };

  // Follow the value when it changes from outside (a clamp, a found year, a reset).
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (settle.current) return; // the player is turning this wheel right now
    const target = index * ITEM;
    if (Math.abs(el.scrollTop - target) > 1) {
      el.scrollTo({ top: target, behavior: mounted.current ? 'smooth' : 'instant' });
    }
    shown.current = index;
    mounted.current = true;
    paint();
  }, [index]);

  useEffect(
    () => () => {
      cancelAnimationFrame(frame.current);
      if (settle.current) clearTimeout(settle.current);
    },
    []
  );

  const onScroll = () => {
    const el = ref.current;
    if (!el) return;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(paint);
    const i = Math.max(0, Math.min(items.length - 1, Math.round(el.scrollTop / ITEM)));
    if (i !== shown.current) {
      shown.current = i;
      try {
        navigator.vibrate?.(2); // a little detent on Android
      } catch {
        // not supported
      }
    }
    if (settle.current) clearTimeout(settle.current);
    settle.current = setTimeout(() => {
      settle.current = null;
      onIndexRef.current(shown.current);
    }, 120);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowUp: -1, ArrowDown: 1, PageUp: -3, PageDown: 3 }[e.key];
    if (step !== undefined) {
      e.preventDefault();
      onIndex(Math.max(0, Math.min(items.length - 1, index + step)));
    } else if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      onIndex(e.key === 'Home' ? 0 : items.length - 1);
    }
  };

  return (
    <div
      ref={ref}
      role="spinbutton"
      aria-label={label}
      aria-valuenow={Number(items[index])}
      aria-valuetext={items[index]}
      aria-disabled={disabled}
      tabIndex={disabled ? -1 : 0}
      onScroll={onScroll}
      onKeyDown={onKeyDown}
      className={`relative z-10 snap-y snap-mandatory overflow-y-scroll overscroll-contain rounded-lg [scrollbar-width:none] focus-visible:outline-offset-4 [&::-webkit-scrollbar]:hidden ${
        disabled ? 'pointer-events-none opacity-50' : 'cursor-grab'
      }`}
      style={{ width, paddingBlock: ITEM * Math.floor(VISIBLE / 2), boxSizing: 'content-box', paddingInline: 4 }}
    >
      {items.map((item, i) => (
        <div
          key={item}
          onClick={() => onIndex(i)}
          className={`grid snap-center place-items-center text-[30px] leading-none font-semibold tabular-nums will-change-transform ${
            dim(i) ? 'text-line' : i === index ? 'text-ink' : 'text-muted'
          }`}
          style={{ height: ITEM }}
        >
          {item}
        </div>
      ))}
    </div>
  );
};
