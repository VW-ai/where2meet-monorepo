import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { ACCENT, MUTED, renderShareCard } from '@/lib/og/share-card';
import { SITE_CONFIG } from '@/lib/seo/metadata';
import { GAME_NAME, tierOf } from '@/features/nyc-dive/model/dive';
import { spotOf } from '@/features/nyc-dive/ui/street';

export const alt = `${GAME_NAME}: name a New York City place few others will`;
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const SHOWN_BLOCKS = 72;
const STRIP = { width: 470, height: 190 };
const CAT = 84;
const PAW =
  '<ellipse cx="12" cy="16" rx="5.2" ry="4.4"/><circle cx="5.6" cy="10.4" r="2.3"/><circle cx="9.4" cy="6.2" r="2.3"/><circle cx="14.6" cy="6.2" r="2.3"/><circle cx="18.4" cy="10.4" r="2.3"/>';

const dataUri = (svg: string | Buffer) =>
  `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;

function stripSvg() {
  const color = tierOf(SHOWN_BLOCKS).color;
  const end = spotOf(SHOWN_BLOCKS);
  const spots = Array.from(
    { length: Math.floor((end - 0.19) / 0.06) + 1 },
    (_, i) => 0.145 + i * 0.06
  );
  const prints = spots
    .map((spot, index) => {
      const side = index % 2 === 0 ? 1 : -1;
      const x = spot * 400;
      const y = 48 + side * 9;
      return `<g transform="translate(${x - 7} ${y - 7}) rotate(90 7 7) scale(0.58)" fill="${color}" opacity="0.9">${PAW}</g>`;
    })
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 96" width="${STRIP.width}" height="${STRIP.height}" preserveAspectRatio="none">
<rect width="400" height="96" fill="#efe9df"/>
<rect width="76" height="96" fill="#e6dfd2"/>
<g stroke="#fff" fill="none">
<path d="M40 0V96" stroke-width="16"/><path d="M122 0V96" stroke-width="9"/><path d="M200 0V96" stroke-width="7"/>
<path d="M268 12V84" stroke-width="5"/><path d="M326 24V72" stroke-width="3.5"/>
<path d="M0 48H240" stroke-width="16"/><path d="M236 48C286 48 296 26 336 30S386 60 400 52" stroke-width="5" stroke-linecap="round"/>
</g>
<path d="M372 4V92" stroke="#cbbfa9" stroke-width="1.5" stroke-dasharray="4 5"/>
${prints}
</svg>`;
}

async function StripCard() {
  const logo = await readFile(path.join(process.cwd(), 'src/components/cat/logo.svg'));
  const catLeft = spotOf(SHOWN_BLOCKS) * STRIP.width - CAT / 2;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', width: STRIP.width }}>
      <div
        style={{
          position: 'relative',
          display: 'flex',
          width: STRIP.width,
          height: STRIP.height,
          borderRadius: 36,
          overflow: 'hidden',
          boxShadow: '0 8px 40px rgba(23, 37, 45, 0.12)',
        }}
      >
        <img src={dataUri(stripSvg())} width={STRIP.width} height={STRIP.height} alt="" />
        <div
          style={{
            position: 'absolute',
            left: catLeft,
            top: STRIP.height / 2 - CAT / 2,
            width: CAT,
            height: CAT,
            borderRadius: CAT,
            backgroundColor: '#fff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 4px 14px rgba(23, 37, 45, 0.22)',
          }}
        >
          <img src={dataUri(logo)} width={60} height={60} alt="" />
        </div>
      </div>
      <div style={{ display: 'flex', alignItems: 'baseline', marginTop: 34, color: '#21252b' }}>
        <div style={{ fontSize: 120, fontWeight: 700, letterSpacing: -4, lineHeight: 1 }}>
          {String(SHOWN_BLOCKS)}
        </div>
        <div style={{ marginLeft: 12, fontSize: 44, fontWeight: 700 }}>blocks</div>
      </div>
      <div style={{ marginTop: 10, fontSize: 40, fontWeight: 700, color: ACCENT }}>
        {tierOf(SHOWN_BLOCKS).name}
      </div>
    </div>
  );
}

export default async function DiveOpengraphImage() {
  return renderShareCard({
    card: await StripCard(),
    text: (
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <div style={{ marginTop: 32, fontSize: 32, fontWeight: 700, color: ACCENT }}>
          {GAME_NAME}
        </div>
        <div
          style={{
            marginTop: 12,
            fontSize: 54,
            fontWeight: 700,
            lineHeight: 1.08,
            letterSpacing: -1.5,
            textWrap: 'balance',
          }}
        >
          Seven questions a day. Name NYC places few others will.
        </div>
        <div style={{ marginTop: 20, fontSize: 28, lineHeight: 1.35, color: MUTED }}>
          The fewer people who pick it, the further off the map you go.
        </div>
        <div style={{ marginTop: 26, fontSize: 26, fontWeight: 600, color: ACCENT }}>
          {`${new URL(SITE_CONFIG.url).host}/nyc/dive`}
        </div>
      </div>
    ),
  });
}
