import { useId, useState, type SVGProps } from 'react';

const ring = 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z';
const box = 'M5 5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z';
const slash = 'M4 4l16 16';

// 24 × 24 strokes: [main, accent]. The accent is drawn underneath.
const icons = {
  check: ['M4 12.5l5 5L20 6.5'],
  close: ['M6 6l12 12M18 6 6 18'],
  plus: ['M12 5v14M5 12h14'],
  minus: ['M5 12h14'],
  chevron: ['M9 5l7 7-7 7'],
  arrow: ['M4 12h16M14 6l6 6-6 6'],
  menu: ['M4 7h16M4 12h16M4 17h16'],
  more: [[5, 12, 19].map(x => `M${x} 11a1 1 0 1 0 0 2 1 1 0 0 0 0-2z`).join('')],
  play: ['M7 4.5v15l12-7.5z'],
  pause: ['M8 5v14M16 5v14'],
  search: ['M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14z', 'M16 16l4.5 4.5'],
  settings: ['M4 7h8M20 7h.01M4 17h.01M12 17h8', 'M16 5a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM8 15a2 2 0 1 0 0 4 2 2 0 0 0 0-4z'],
  home: ['M4 11l8-7 8 7v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z', 'M12 15v5'],
  user: ['M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8z', 'M5 21a7 7 0 0 1 14 0'],
  bell: ['M6 9a6 6 0 0 1 12 0v4l2 4H4l2-4z', 'M10.5 20a1.5 1.5 0 0 0 3 0'],
  mail: [box, 'M3.5 7.5 12 13l8.5-5.5'],
  calendar: ['M6 5h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM8 3v4M16 3v4M4 10h16', 'M8 15h.01M12 15h.01M16 15h.01'],
  clock: [ring, 'M12 7v5l3.5 2'],
  card: [`${box}M7 15h3`, 'M3 10h18'],
  lock: ['M7 11h10a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2zM8 11V8a4 4 0 0 1 8 0v3', 'M12 15v2'],
  eye: ['M2.5 12C5 7.7 8.2 5.5 12 5.5s7 2.2 9.5 6.5c-2.5 4.3-5.7 6.5-9.5 6.5S5 16.3 2.5 12z', 'M12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z'],
  mic: ['M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3z', 'M6 11a6 6 0 0 0 12 0M12 17v4'],
  heart: ['M12 20 4.5 12.5a4.6 4.6 0 0 1 6.5-6.5l1 1 1-1a4.6 4.6 0 0 1 6.5 6.5z'],
  star: ['M12 3.1l2.47 6.1 6.56.46-5.04 4.24 1.59 6.39L12 16.8l-5.58 3.49 1.59-6.39-5.04-4.24 6.56-.46z'],
  link: ['M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1', 'M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1-1'],
  copy: ['M10 8h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2z', 'M4 14V6a2 2 0 0 1 2-2h8'],
  edit: ['M4 20l1-5L16 4l4 4L9 19z', 'M14 6l4 4'],
  trash: ['M6.3 10.5l.7 8.5a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l.7-8.5M10 12v5M14 12v5', 'M4 7h16M9 7V4h6v3'],
  archive: ['M3 4h18v5H3zM5 9v9a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9', 'M10 13h4'],
  send: ['M21 3l-7 18-4-7-7-4z', 'M21 3 10 14'],
  download: ['M12 4v12M7 11l5 5 5-5', 'M5 20h14'],
  undo: ['M8 5 4 9l4 4', 'M4 9h10.5a5.5 5.5 0 0 1 0 11H9'],
  info: [ring, 'M12 11v5M12 8h.01'],
  alert: ['M12 4 3 20h18z', 'M12 10v4M12 17h.01'],
  sun: ['M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z', 'M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4'],
  moon: ['M20 14.5A8.5 8.5 0 1 1 9.5 4a7.5 7.5 0 0 0 10.5 10.5z'],
} satisfies Record<string, string[]>;

export type IconName = keyof typeof icons;
export const iconNames = Object.keys(icons) as IconName[];

export interface IconProps extends SVGProps<SVGSVGElement> {
  name: IconName;
  /** Accessible name. Without it the icon is hidden from assistive technology. */
  label?: string;
  /** Strikes the icon through. Pass a boolean, not undefined, to animate the change. */
  off?: boolean;
  /** Quarter turns clockwise. */
  turn?: number;
  /** One colour, without the accent. */
  plain?: boolean;
}

export function Icon({ name, label, off, turn, plain, className, style, ...rest }: IconProps) {
  const id = useId();
  const [first] = useState(name);
  const [changed, setChanged] = useState(false);
  if (!changed && name !== first) setChanged(true);
  const [main, accent] = icons[name];
  const strike = off !== undefined;
  return (
    <svg viewBox="0 0 24 24" role={label ? 'img' : undefined} aria-label={label} aria-hidden={!label || undefined} {...rest}
      className={className ? `ootb-icon ${className}` : 'ootb-icon'} data-off={off || undefined} data-plain={plain || undefined}
      style={{ rotate: turn === undefined ? undefined : `${turn * 90}deg`, ...style }}>
      {strike && (
        <mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
          <rect width="24" height="24" fill="#fff" stroke="none" />
          <path d={slash} pathLength={1} data-slash stroke="#000" strokeWidth="5" />
        </mask>
      )}
      <g key={name} mask={strike ? `url(#${id})` : undefined} data-draw={changed || undefined}>
        {accent && <path d={accent} pathLength={1} data-accent />}
        <path d={main} pathLength={1} />
      </g>
      {strike && <path d={slash} pathLength={1} data-slash />}
    </svg>
  );
}
