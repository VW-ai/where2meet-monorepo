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

/* Each drawing keeps the top 45% calm, because the title sits there. */
const DRAWINGS: Record<PosterArt, ReactNode> = {
  bowl: (
    <>
      <circle cx="50" cy="72" r="46" fill="#e34a35" />
      <path
        d="M68 36c-4-4 4-7 0-12M78 32c-4-4 4-7 0-12M88 36c-4-4 4-7 0-12"
        stroke="#ffe7b0"
        strokeWidth="2"
        opacity=".75"
      />
      <path d="M6 68h88c0 24-18 40-44 40S6 92 6 68Z" fill="#1d2b5e" />
      <path
        d="M10 82c4 4 8 4 12 0s8-4 12 0 8 4 12 0 8-4 12 0 8 4 12 0 8-4 12 0 6 3 8 1"
        stroke="#ffd23f"
        strokeWidth="2.4"
      />
      <ellipse cx="50" cy="68" rx="44" ry="13" fill="#fff4dc" />
      <ellipse cx="50" cy="68.5" rx="39.5" ry="10.4" fill="#e08a2c" />
      <path d="M62 50h16v20c-5 2-11 2-16 1Z" fill="#17382b" />
      <path
        d="M16 69c6-5 12 4 18-1s12 4 18-1M18 73c6-5 12 4 18-1s12 4 18-1M24 65c6-5 10 3 16-1s8 3 14-1"
        stroke="#ffe08a"
        strokeWidth="2.2"
      />
      <ellipse cx="34" cy="63" rx="9" ry="5.6" fill="#fffaf0" />
      <ellipse cx="34" cy="63" rx="4.6" ry="3" fill="#ff9d1f" />
      <ellipse cx="68" cy="74" rx="9" ry="4" fill="#fffaf0" />
      <path d="M63 74c2-3 8-3 9 0s-5 3-5 1" stroke="#ee5f86" strokeWidth="1.5" />
      <path d="M50 75h2M55 64h2M47 70h2M78 68h2M22 68h2" stroke="#7fc44c" strokeWidth="2.4" />
      <path d="M99 40 54 66M102 46 57 69" stroke="#3b1d14" strokeWidth="2.8" />
    </>
  ),
  moon: (
    <>
      <circle cx="50" cy="80" r="43" fill="#f2668f" opacity=".25" />
      <circle cx="50" cy="80" r="35" fill="#ff9db8" />
      <path d="M15 80a35 35 0 0 0 70 0c-12 7-22-5-35 0s-24 7-35 0Z" fill="#ff7f9f" />
      <g transform="rotate(13 33 70)">
        <path d="M20 50h26c1 15-3 25-13 25S19 65 20 50Z" fill="#fff" fillOpacity=".5" />
        <path d="M20.4 59h25.2c-.9 10-5 16-12.6 16S21.3 69 20.4 59Z" fill="#a3123f" />
        <path d="M33 75v24M24 100h18" stroke="#fff" strokeWidth="2" />
        <path d="M25 54c0 5 .6 8 2 11" stroke="#fff" strokeWidth="1.5" />
      </g>
      <g transform="rotate(-13 67 70)">
        <path d="M54 50h26c1 15-3 25-13 25S53 65 54 50Z" fill="#fff" fillOpacity=".5" />
        <path d="M54.4 59h25.200c-.9 10-5 16-12.6 16S55.3 69 54.4 59Z" fill="#a3123f" />
        <path d="M67 75v24M58 100h18" stroke="#fff" strokeWidth="2" />
        <path d="M59 54c0 5 .6 8 2 11" stroke="#fff" strokeWidth="1.5" />
      </g>
      <path d="M50 40v-5M44 42l-3-4M56 42l3-4" stroke="#ffe08a" strokeWidth="1.8" />
      <g fill="#ffe3ec">
        <circle cx="9" cy="52" r=".9" />
        <circle cx="91" cy="47" r="1.1" />
        <circle cx="84" cy="60" r=".7" />
        <circle cx="14" cy="66" r=".7" />
      </g>
    </>
  ),
  grid: (
    <>
      <path
        d="M-4 46H104M-4 62H104M-4 78H104M-4 94H104M10 42V104M30 42V104M50 42V104M70 42V104M90 42V104"
        stroke="#7fcfa6"
        strokeWidth="8"
        strokeLinecap="butt"
        opacity=".55"
      />
      <circle cx="30" cy="76" r="22" fill="#0f3d2e" opacity=".16" />
      <circle cx="29" cy="74" r="22" fill="#fff" />
      <circle cx="29" cy="74" r="16.5" fill="#f1f6ee" />
      <path d="M29 74V59a15 15 0 0 1 13.5 8.500Z" fill="#ff6a3d" />
      <path d="M29 74l13.5-6.500A15 15 0 0 1 36 87Z" fill="#ffd23f" />
      <path d="M29 74l7 13a15 15 0 0 1-20-5Z" fill="#3f9d5c" />
      <path d="M29 74l-13 8a15 15 0 0 1 13-23Z" fill="#8ed16f" />
      <circle cx="23" cy="69" r="2.2" fill="#e8423a" />
      <circle cx="21" cy="75" r="1.8" fill="#e8423a" />
      <circle cx="76" cy="62" r="13" fill="#0f3d2e" opacity=".16" />
      <circle cx="75" cy="60.5" r="13" fill="#ff8a4c" />
      <circle cx="75" cy="60.5" r="10" fill="#ffb35c" />
      <path
        d="M75 50.500v20M65 60.500h20M68 53.500l14 14M82 53.500l-14 14"
        stroke="#fff3d6"
        strokeWidth="1.2"
      />
      <path
        d="M62 80v20M58.5 78v6c0 2 1.5 3 3.5 3s3.5-1 3.5-3v-6M90 100V79c-5 2-6 9-5 14h5"
        stroke="#0f3d2e"
        strokeWidth="2.4"
      />
      <path d="M78 84c-5-4 0-8 0-4 0-4 5 0 0 4Z" fill="#e8423a" />
    </>
  ),
  route: (
    <>
      <circle cx="78" cy="50" r="13" fill="#ff6a3d" />
      <path d="M0 62c18-12 34-12 52-2s32 8 48-2v42H0Z" fill="#8fcf3c" />
      <path d="M0 74c20-12 40-6 56 0s30 6 44-2v28H0Z" fill="#2f8f4e" />
      <path
        d="M-6 108C10 78 34 100 48 86S44 70 62 66s24 4 46-8"
        stroke="#16301b"
        strokeWidth="17"
      />
      <path
        d="M-6 108C10 78 34 100 48 86S44 70 62 66s24 4 46-8"
        stroke="#fff"
        strokeWidth="1.4"
        strokeDasharray="4 5"
      />
      <path d="M10 68v-9M16 66v-7M88 78V68" stroke="#16301b" strokeWidth="1.6" />
      <circle cx="10" cy="57" r="5" fill="#16301b" />
      <circle cx="16.5" cy="58" r="3.5" fill="#2f8f4e" />
      <circle cx="88" cy="66" r="5.5" fill="#16301b" />
      <path d="M66 84l8-3 5 5 9 2c3 1 4 3 4 6H66Z" fill="#fff" />
      <path d="M66 94h26" stroke="#ff6a3d" strokeWidth="3.5" />
      <path d="M74 82.500l3-2M77 85l3-2" stroke="#16301b" strokeWidth="1.3" />
    </>
  ),
  confetti: (
    <>
      <path
        d="M50 70 10 40M50 70 2 66M50 70 90 40M50 70 98 66"
        stroke="#ff8a45"
        strokeWidth="9"
        opacity=".6"
      />
      <path d="M18 50h64L50 82Z" fill="#fff4e0" />
      <path d="M25 57h50L50 82Z" fill="#ff5f8f" />
      <path d="M31 63h38L50 82Z" fill="#e83e74" />
      <path d="M50 82v16M36 100h28" stroke="#fff4e0" strokeWidth="3" />
      <path d="M60 60 76 38" stroke="#2c5fd6" strokeWidth="2.6" />
      <circle cx="42" cy="56" r="6" fill="#c81e3a" />
      <path d="M42 50c1-5 4-7 8-8" stroke="#3f7d3a" strokeWidth="1.5" />
      <circle cx="40" cy="54" r="1.4" fill="#ffb3c4" />
      <g strokeWidth="2.8">
        <path d="M10 56l4 3M88 80l4-2M16 88l2 4M80 92l3 3" stroke="#ffd23f" />
        <path d="M8 74l4-2M90 56l3 4M28 92l4-1" stroke="#2c5fd6" />
        <path d="M22 74l1 4M76 76l4 1M92 92l-3 1" stroke="#fff4e0" />
      </g>
    </>
  ),
  dice: (
    <>
      <path d="M50 52 112 83 50 114-12 83Z" fill="#163c9c" />
      <path
        d="M50 52l15.5 7.750L50 67.500l-15.5-7.750ZM81 67.500l15.5 7.750L81 83l-15.5-7.750ZM19 67.500l15.5 7.750L19 83 3.5 75.250ZM50 83l15.5 7.750L50 98.500l-15.5-7.750Z"
        fill="#ffd23f"
      />
      <path d="M50 67.500l15.5 7.750L50 83l-15.5-7.750Z" fill="#fff" opacity=".9" />
      <path d="M62 42 80 51v20L62 80 44 71V51Z" fill="#fff" />
      <path d="M44 51l18 9v20l-18-9Z" fill="#dfe6fb" />
      <path d="M80 51l-18 9v20l18-9Z" fill="#b9c8f5" />
      <g fill="#163c9c">
        <ellipse cx="62" cy="51" rx="3.2" ry="1.7" />
        <ellipse cx="49" cy="60" rx="1.6" ry="2.4" />
        <ellipse cx="57" cy="71" rx="1.6" ry="2.4" />
        <ellipse cx="53" cy="65.5" rx="1.6" ry="2.4" />
        <ellipse cx="67" cy="64" rx="1.6" ry="2.4" />
        <ellipse cx="75" cy="67" rx="1.6" ry="2.4" />
      </g>
      <path d="M12 84c0-4 3-5 4-13h8c1 8 4 9 4 13 0 5-16 5-16 0Z" fill="#ff5a3c" />
      <circle cx="20" cy="65" r="6.5" fill="#ff5a3c" />
      <circle cx="18" cy="63" r="1.8" fill="#ffb7a6" />
      <path d="M82 97c0-3 3-4 3.5-10h7c.5 6 3.5 7 3.5 10 0 4-14 4-14 0Z" fill="#35c48d" />
      <circle cx="89" cy="82" r="5.5" fill="#35c48d" />
    </>
  ),
};

/** Long titles step down so they stay on the poster. */
export function titleScale(title: string): number {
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
