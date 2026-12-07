/**
 * The game's icon set: drawn on a 24-unit grid, 2px round strokes, currentColor.
 * One family everywhere (no emoji as icons). Decorative by default: pass `label`
 * when an icon carries meaning on its own.
 */
import type { CSSProperties } from 'react';
import type { Compass } from '../../shared/api';

const PATHS = {
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M16 3v4M8 3v4M3 10h18" />
    </>
  ),
  pin: (
    <>
      <path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21Z" />
      <circle cx="12" cy="9.5" r="2.5" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m20 20-4.2-4.2" />
    </>
  ),
  close: <path d="M6 6l12 12M18 6 6 18" />,
  check: <path d="m5 12.5 4.5 4.5L19 7" />,
  arrowLeft: <path d="M19 12H5m6-6-6 6 6 6" />,
  arrowRight: <path d="M5 12h14m-6-6 6 6-6 6" />,
  arrowUp: <path d="M12 19V5m-6 6 6-6 6 6" />,
  camera: (
    <>
      <path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z" />
      <circle cx="12" cy="13" r="3.5" />
    </>
  ),
  users: (
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.5a6.5 6.5 0 0 1 3.5 5.5" />
    </>
  ),
  flame: <path d="M12 21c-3.9 0-7-2.8-7-6.6 0-3.9 3.3-5.6 4-9.4 2.6 1.5 3.6 3.9 3.6 5.6.9-.6 1.6-1.7 1.8-3C17 9.3 19 12 19 14.4 19 18.2 15.9 21 12 21Z" />,
  trophy: (
    <>
      <path d="M8 4h8v6a4 4 0 0 1-8 0V4ZM8 6H4.5v1.5A3.5 3.5 0 0 0 8 11M16 6h3.5v1.5A3.5 3.5 0 0 1 16 11" />
      <path d="M12 14v3m-4 3h8l-1-3H9l-1 3Z" />
    </>
  ),
  bolt: <path d="M13 3 5 13.5h6L10 21l8-10.5h-6L13 3Z" />,
  bell: <path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15L6 16Zm4 4.5a2.2 2.2 0 0 0 4 0" />,
  bulb: <path d="M9 17.5h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.4.4.6.9.6 1.5v.7h6v-.7c0-.6.2-1.1.6-1.5A6 6 0 0 0 12 3Z" />,
  message: <path d="M5 5h14a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-8l-5 4v-4H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z" />,
  album: (
    <>
      <rect x="3" y="6" width="14" height="14" rx="1.5" />
      <path d="M7 3h12.5A1.5 1.5 0 0 1 21 4.5V17M3 16l4-4 3.5 3.5L13 13l4 4" />
    </>
  ),
  play: <path d="M8 5.5v13a.8.8 0 0 0 1.2.7l10-6.5a.8.8 0 0 0 0-1.4l-10-6.5A.8.8 0 0 0 8 5.5Z" />,
  star: <path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.8L12 3.5Z" />,
  caretDown: <path d="M6 9l6 6 6-6" />,
  film: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M7 4v16M17 4v16M3 8h4M3 12h4M3 16h4M17 8h4M17 12h4M17 16h4" />
    </>
  ),
  expand: <path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7" />,
  globe: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.5 12h17M12 3.5c2.4 2.3 3.5 5.2 3.5 8.5s-1.1 6.2-3.5 8.5c-2.4-2.3-3.5-5.2-3.5-8.5S9.6 5.8 12 3.5Z" />
    </>
  ),
  lock: <path d="M7 11V8a5 5 0 0 1 10 0v3M6 11h12v9H6z" />,
} as const;

export type IconName = keyof typeof PATHS;

type Props = {
  name: IconName;
  className?: string;
  /** Filled shapes (star, play) read better solid. */
  filled?: boolean;
  /** Give a label only when the icon is the only thing saying what it means. */
  label?: string;
  style?: CSSProperties;
};

export const Icon = ({ name, className = 'h-4 w-4', filled = false, label, style }: Props) => (
  <svg
    viewBox="0 0 24 24"
    className={`shrink-0 ${className}`}
    style={style}
    fill={filled ? 'currentColor' : 'none'}
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
  >
    {PATHS[name]}
  </svg>
);

const BEARING: Record<Compass, number> = { N: 0, NE: 45, E: 90, SE: 135, S: 180, SW: 225, W: 270, NW: 315 };
const COMPASS_NAME: Record<Compass, string> = {
  N: 'north',
  NE: 'north-east',
  E: 'east',
  SE: 'south-east',
  S: 'south',
  SW: 'south-west',
  W: 'west',
  NW: 'north-west',
};

/** An arrow pointing the way to the real place. */
export const CompassArrow = ({ dir, className = 'h-3.5 w-3.5' }: { dir: Compass; className?: string }) => (
  <Icon name="arrowUp" className={className} label={`go ${COMPASS_NAME[dir]}`} style={{ transform: `rotate(${BEARING[dir]}deg)` }} />
);
