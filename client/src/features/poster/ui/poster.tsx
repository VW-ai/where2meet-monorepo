import '@fontsource/anton/latin-400.css';
import '@fontsource/bagel-fat-one/latin-400.css';
import '@fontsource/fraunces/latin-600.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/instrument-serif/latin-400.css';
import '@fontsource/rubik-mono-one/latin-400.css';
import '@fontsource/shrikhand/latin-400.css';
import './poster.css';
import type { CSSProperties, ReactNode } from 'react';
import { FONTS, type FontId, type Poster as PosterData, type PosterArt } from '../model/posters';

const DRAWINGS: Record<PosterArt, ReactNode> = {
  bowl: (
    <>
      <path d="M30 66h48a24 24 0 0 1-48 0Z" fill="currentColor" />
      <path
        d="M42 60c0-5 4-5 4-10M54 60c0-5 4-5 4-10M66 60c0-5 4-5 4-10"
        stroke="currentColor"
        strokeWidth="2.5"
      />
      <path d="M92 44 64 64M94 50 66 66" stroke="#3b2a1a" strokeWidth="2.5" />
    </>
  ),
  moon: (
    <>
      <path d="M68 48a18 18 0 1 0 17.5 22A16 16 0 0 1 68 48Z" fill="currentColor" />
      <g fill="currentColor">
        <circle cx="18" cy="62" r="1.6" />
        <circle cx="34" cy="74" r="1.6" />
        <circle cx="88" cy="42" r="1.6" />
        <circle cx="14" cy="84" r="1.6" />
        <circle cx="46" cy="56" r="1.6" />
      </g>
    </>
  ),
  grid: (
    <>
      <path
        d="M12 0V100M37 0V100M62 0V100M87 0V100M0 12H100M0 37H100M0 62H100M0 87H100"
        stroke="currentColor"
        strokeOpacity=".18"
        strokeWidth="5"
      />
      <circle cx="62" cy="62" r="9" fill="currentColor" />
    </>
  ),
  route: (
    <>
      <path
        d="M8 82C30 82 22 64 44 64S66 52 86 56"
        stroke="currentColor"
        strokeWidth="5"
        strokeDasharray="1 9"
      />
      <circle cx="8" cy="82" r="5" fill="currentColor" />
      <circle cx="86" cy="56" r="7" stroke="currentColor" strokeWidth="4" />
    </>
  ),
  confetti: (
    <>
      <rect x="14" y="58" width="6" height="12" rx="2" fill="#ffd23f" />
      <rect
        x="80"
        y="52"
        width="6"
        height="12"
        rx="2"
        fill="#fff4e0"
        transform="rotate(37 80 52)"
      />
      <rect
        x="66"
        y="66"
        width="6"
        height="12"
        rx="2"
        fill="#2c5fd6"
        transform="rotate(74 66 66)"
      />
      <rect
        x="30"
        y="70"
        width="6"
        height="12"
        rx="2"
        fill="#fff4e0"
        transform="rotate(111 30 70)"
      />
      <rect
        x="88"
        y="72"
        width="6"
        height="12"
        rx="2"
        fill="#ffd23f"
        transform="rotate(148 88 72)"
      />
      <rect
        x="46"
        y="56"
        width="6"
        height="12"
        rx="2"
        fill="#2c5fd6"
        transform="rotate(185 46 56)"
      />
      <rect
        x="56"
        y="76"
        width="6"
        height="12"
        rx="2"
        fill="#fff4e0"
        transform="rotate(222 56 76)"
      />
    </>
  ),
  dice: (
    <>
      <rect
        x="20"
        y="54"
        width="28"
        height="28"
        rx="6"
        fill="#ffd23f"
        transform="rotate(-10 34 68)"
      />
      <rect x="52" y="44" width="34" height="34" rx="7" fill="#fff" transform="rotate(12 69 61)" />
      <g fill="#2c5fd6">
        <circle cx="62" cy="52" r="3" />
        <circle cx="69" cy="60" r="3" />
        <circle cx="76" cy="68" r="3" />
      </g>
    </>
  ),
};

/** Long titles step down so they stay on the poster. */
function titleScale(title: string): number {
  if (title.length > 60) return 0.45;
  if (title.length > 36) return 0.58;
  if (title.length > 20) return 0.75;
  return 1;
}

/**
 * A square plan poster. It scales with its box, so one component draws the home page's
 * small cards, the create page's preview and the invite.
 */
export function Poster({
  poster,
  title = poster.name,
  font,
  children,
}: {
  poster: PosterData;
  /** Pass an empty string for the artwork alone. */
  title?: string;
  font?: FontId | null;
  /** Sits on the bottom edge. */
  children?: ReactNode;
}) {
  const { family, weight } = FONTS[font ?? poster.font];
  const style: CSSProperties = { color: poster.color };
  if (poster.kind === 'drawn') style.background = poster.background;
  return (
    <div className="poster" data-kind={poster.kind} style={style}>
      {poster.kind === 'photo' ? (
        <img src={poster.photo} alt="" width={480} height={480} />
      ) : (
        <svg viewBox="0 0 100 100" fill="none" strokeLinecap="round" aria-hidden="true">
          {DRAWINGS[poster.art]}
        </svg>
      )}
      {title && (
        <span
          className="poster-title"
          style={{
            fontFamily: family,
            fontWeight: weight,
            fontSize: `${poster.size * titleScale(title)}cqw`,
            textTransform: font ? undefined : poster.textCase,
          }}
        >
          {title}
        </span>
      )}
      {children && <span className="poster-foot">{children}</span>}
    </div>
  );
}
