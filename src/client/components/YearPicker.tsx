/**
 * PLACEHOLDER year picker – a slider plus −/+ buttons.
 *
 * TODO(Member B): replace with the real thing:
 *  - a horizontal "film strip" or timeline with decade ticks, one-finger drag
 *  - fine-tune by single years (−/+ or a wheel), keyboard accessible
 *  - show the bounds learned so far ("older than 1960, younger than 1890") as a shaded range
 * Keep the same props so the Play screen doesn't change.
 */
import { YEAR_MAX, YEAR_MIN } from '../../shared/game';

type Props = {
  value: number;
  onChange: (year: number) => void;
  disabled?: boolean;
};

const clamp = (y: number) => Math.min(YEAR_MAX, Math.max(YEAR_MIN, y));

export const YearPicker = ({ value, onChange, disabled = false }: Props) => (
  <div className="flex w-full flex-col gap-1">
    <div className="flex items-center justify-between gap-2">
      <button className="btn-secondary px-4 py-1" disabled={disabled} onClick={() => onChange(clamp(value - 1))} aria-label="One year earlier">
        −
      </button>
      <span className="text-3xl font-black tabular-nums">{value}</span>
      <button className="btn-secondary px-4 py-1" disabled={disabled} onClick={() => onChange(clamp(value + 1))} aria-label="One year later">
        +
      </button>
    </div>
    <input
      type="range"
      aria-label="Year"
      min={YEAR_MIN}
      max={YEAR_MAX}
      step={1}
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(Number(e.target.value))}
    />
  </div>
);
