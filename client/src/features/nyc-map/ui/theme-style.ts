import type { CSSProperties } from 'react';
import type { LiveTheme } from '../model/themes';
import { DISPLAY_FONT, DISPLAY_SCALE } from './fonts';

/** The theme's colors and display font as CSS variables, for classes like `text-[var(--ink)]`. */
export function themeStyle(theme: LiveTheme): CSSProperties {
  const { palette } = theme;
  return {
    '--ink': palette.ink,
    '--muted': palette.muted,
    '--soft': palette.soft,
    '--accent': palette.accent,
    '--accent-ink': palette.accentInk,
    '--land': palette.land,
    '--road': palette.road,
    '--display': DISPLAY_FONT[theme.font],
    '--display-scale': DISPLAY_SCALE[theme.font],
  } as CSSProperties;
}

/** The texture a theme's pattern draws, or nothing for `none`. */
export function patternBackground(theme: LiveTheme, size: number): CSSProperties {
  if (theme.pattern === 'grid') return gridBackground(theme.palette.road, size);
  if (theme.pattern === 'snow') return snowBackground(size * 2);
  return {};
}

/** Three offset layers of white dots, so the snow does not read as a grid. */
function snowBackground(size: number): CSSProperties {
  const a = size;
  const b = Math.round(size * 0.62);
  const c = Math.round(size * 1.37);
  return {
    backgroundImage: [
      'radial-gradient(circle, #fff 1.4px, transparent 1.9px)',
      'radial-gradient(circle, rgba(255,255,255,.75) 1px, transparent 1.5px)',
      'radial-gradient(circle, rgba(255,255,255,.55) 0.8px, transparent 1.3px)',
    ].join(', '),
    backgroundSize: `${a}px ${a}px, ${b}px ${b}px, ${c}px ${c}px`,
    backgroundPosition: `0 0, ${Math.round(a / 3)}px ${Math.round(a / 2)}px, ${Math.round(a / 1.6)}px ${Math.round(a / 5)}px`,
  };
}

/** Graph paper lines, for a theme whose pattern is `grid`. */
function gridBackground(color: string, size: number): CSSProperties {
  return {
    backgroundImage: `linear-gradient(${color} 1px, transparent 1px), linear-gradient(90deg, ${color} 1px, transparent 1px)`,
    backgroundSize: `${size}px ${size}px`,
  };
}
