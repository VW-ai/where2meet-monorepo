import '@fontsource/anton/latin-400.css';
import '@fontsource/bagel-fat-one/latin-400.css';
import '@fontsource/fraunces/latin-600.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/instrument-serif/latin-400.css';
import '@fontsource/rubik-mono-one/latin-400.css';
import '@fontsource/shrikhand/latin-400.css';
import './poster.css';
import type { CSSProperties, ReactNode } from 'react';
import { FONTS, titleScale, type FontId, type Poster as PosterData } from '../model/posters';
import { DRAWINGS } from './poster-art';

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
