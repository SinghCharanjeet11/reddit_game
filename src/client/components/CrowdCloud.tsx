/**
 * PLACEHOLDER crowd reveal – a row of dots plus the crowd's mean colour.
 *
 * TODO(Member B): make this the "wow" moment:
 *  - picks drift in as glowing dots around a hue ring (use crowd.sample + hueHistogram)
 *  - the crowd mean blooms in the centre, your pick lands with a ring around it
 *  - score counts up; under MIN_CROWD_FOR_CONFIDENCE show "the crowd is still forming"
 *  - respect prefers-reduced-motion
 */
import type { CrowdStats } from '../../shared/api';
import { type Oklch, toCss } from '../../shared/color';

type Props = {
  crowd: CrowdStats;
  mine: Oklch;
};

export const CrowdCloud = ({ crowd, mine }: Props) => (
  <div className="flex flex-col items-center gap-4">
    <div className="flex max-w-xs flex-wrap justify-center gap-1">
      {crowd.sample.map((c, i) => (
        <span key={i} className="h-3 w-3 rounded-full" style={{ background: toCss(c) }} />
      ))}
    </div>
    <div className="flex items-end gap-6">
      <Swatch label="You" color={mine} />
      {crowd.mean && <Swatch label="Crowd" color={crowd.mean} />}
    </div>
    <p className="text-xs text-neutral-500">{crowd.count} players so far</p>
  </div>
);

export const Swatch = ({ label, color }: { label: string; color: Oklch }) => (
  <div className="flex flex-col items-center gap-1">
    <div className="h-16 w-16 rounded-2xl shadow" style={{ background: toCss(color) }} />
    <span className="text-xs text-neutral-500">{label}</span>
  </div>
);
