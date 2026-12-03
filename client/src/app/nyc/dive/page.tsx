import type { Metadata } from 'next';
import { loadTodayDive } from '@/features/nyc-dive/lib/source';
import { dayLabel, DIVE_PATH, PACKS_PATH } from '@/features/nyc-dive/model/dive';
import { DiveFlow } from '@/features/nyc-dive/ui/dive-flow';
import { DivePage } from '@/features/nyc-dive/ui/dive-page';
import { createMetadata } from '@/lib/seo/metadata';

export const revalidate = 60;

export const metadata: Metadata = createMetadata({
  title: 'NYC Deep Dive, a daily New York City places game',
  description:
    'Seven questions a day about New York City places. Name a real spot that fits each one, and the fewer people who pick the same one, the deeper you dive.',
  canonical: DIVE_PATH,
  image: { url: `${DIVE_PATH}/opengraph-image`, alt: 'NYC Deep Dive' },
});

export default async function NycDivePage() {
  const dive = await loadTodayDive();
  if (dive?.kind !== 'daily') {
    return (
      <DivePage
        eyebrow={null}
        title="Today’s dive isn’t ready. Try again in a minute."
        intro={null}
        link={null}
      />
    );
  }
  return (
    <DivePage
      eyebrow={`#${dive.number} · ${dayLabel(dive.date)}`}
      title="Seven questions. Name places few others will."
      intro="Each answer dives up to 100 m. The fewer people who pick your place, the deeper you go."
      link={{ href: PACKS_PATH, label: 'Themed packs' }}
    >
      <DiveFlow dive={dive} />
    </DivePage>
  );
}
