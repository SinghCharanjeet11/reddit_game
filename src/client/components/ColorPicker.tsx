/**
 * PLACEHOLDER colour picker – three sliders so the loop works end to end.
 *
 * TODO(Member B): replace with the real thing:
 *  - big OKLCH wheel (angle = hue, radius = chroma) drawn on <canvas>
 *  - vertical lightness strip beside it
 *  - one-finger drag, works with pointer events (mouse + touch)
 *  - live preview swatch, haptic-ish feedback, keyboard accessible
 * Keep the same props so the Play screen doesn't change.
 */
import type { Oklch } from '../../shared/color';
import { toCss } from '../../shared/color';

type Props = {
  value: Oklch;
  onChange: (value: Oklch) => void;
};

export const ColorPicker = ({ value, onChange }: Props) => (
  <div className="flex w-full max-w-xs flex-col gap-3">
    <div className="h-24 rounded-2xl shadow-inner" style={{ background: toCss(value) }} />
    <Slider label="Hue" min={0} max={360} step={1} value={value.h} onChange={(h) => onChange({ ...value, h })} />
    <Slider label="Colourfulness" min={0} max={0.32} step={0.005} value={value.c} onChange={(c) => onChange({ ...value, c })} />
    <Slider label="Lightness" min={0.15} max={0.95} step={0.01} value={value.l} onChange={(l) => onChange({ ...value, l })} />
  </div>
);

type SliderProps = {
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (v: number) => void;
};

const Slider = ({ label, min, max, step, value, onChange }: SliderProps) => (
  <label className="flex flex-col text-xs text-neutral-500">
    {label}
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
    />
  </label>
);
