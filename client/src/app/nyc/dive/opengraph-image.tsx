import { MUTED, renderShareCard } from '@/lib/og/share-card';
import { SITE_CONFIG } from '@/lib/seo/metadata';
import { loadTodayQuestion } from '@/features/nyc-dive/lib/today';

export const alt = 'NYC Deep Dive: name a New York City place few others will';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const revalidate = 3600;

const NAVY = '#16324a';
const BANDS = ['#d6edf2', '#a8d5e2', '#6fb3c9', '#3b84a1', '#1d5470'];
const SHOWN_DEPTH = 87;

function GaugeCard() {
  const height = 440;
  const markerTop = (height * SHOWN_DEPTH) / 100;
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 20 }}>
      <div
        style={{
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          width: 132,
          height,
          borderRadius: 32,
          overflow: 'hidden',
          boxShadow: '0 8px 40px rgba(23, 37, 45, 0.12)',
        }}
      >
        {BANDS.map((color) => (
          <div key={color} style={{ flex: 1, backgroundColor: color }} />
        ))}
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: markerTop - 2,
            width: 132,
            height: 4,
            backgroundColor: 'rgba(255,255,255,0.85)',
          }}
        />
        <div
          style={{
            position: 'absolute',
            left: 48,
            top: markerTop - 18,
            width: 36,
            height: 36,
            borderRadius: 18,
            border: '6px solid #fff',
            backgroundColor: NAVY,
          }}
        />
      </div>
      <div
        style={{
          display: 'flex',
          marginTop: markerTop - 40,
          fontSize: 68,
          fontWeight: 700,
          letterSpacing: -2,
          color: NAVY,
        }}
      >
        {`${SHOWN_DEPTH} m`}
      </div>
    </div>
  );
}

export default async function DiveOpengraphImage() {
  const question = await loadTodayQuestion();
  return renderShareCard({
    card: <GaugeCard />,
    text: (
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <div style={{ marginTop: 32, fontSize: 30, fontWeight: 700, color: NAVY }}>
          NYC Deep Dive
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
          {question?.prompt ?? 'Name a New York City place few others will.'}
        </div>
        <div style={{ marginTop: 20, fontSize: 28, lineHeight: 1.35, color: MUTED }}>
          The fewer people who pick it, the deeper you dive.
        </div>
        <div style={{ marginTop: 26, fontSize: 26, fontWeight: 600, color: NAVY }}>
          {`${new URL(SITE_CONFIG.url).host}/nyc/dive`}
        </div>
      </div>
    ),
  });
}
