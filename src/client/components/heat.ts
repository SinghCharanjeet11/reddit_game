/** Tailwind classes for each heat band (colours defined in styles/index.css). */
import type { Heat } from '../../shared/api';

export const HEAT_BG: Record<Heat, string> = {
  cold: 'bg-cold/20 border-cold/60',
  cool: 'bg-cool/20 border-cool/60',
  warm: 'bg-warm/25 border-warm/70',
  hot: 'bg-hot/20 border-hot/60',
  exact: 'bg-exact/20 border-exact',
};

export const HEAT_DOT: Record<Heat, string> = {
  cold: 'bg-cold',
  cool: 'bg-cool',
  warm: 'bg-warm',
  hot: 'bg-hot',
  exact: 'bg-exact',
};
