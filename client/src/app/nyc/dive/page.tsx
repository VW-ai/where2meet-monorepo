import type { Metadata } from 'next';
import { loadPack } from '@/features/nyc-dive/lib/source';
import {
  dayLabel,
  GAME_NAME,
  NYC_DIVE_PATH,
  NYC_PACK,
  PACKS_PATH,
} from '@/features/nyc-dive/model/dive';
import { DiveFlow } from '@/features/nyc-dive/ui/dive-flow';
import { DiveHeading, DivePage, DivePaper } from '@/features/nyc-dive/ui/dive-page';
import { createMetadata } from '@/lib/seo/metadata';

export const revalidate = 60;

export const metadata: Metadata = createMetadata({
  title: `${GAME_NAME} NYC, a daily New York City places game`,
  description:
    'Seven questions a day about New York City places. Name a real spot that fits each one. The fewer people who pick it, the further off the map you go.',
  canonical: NYC_DIVE_PATH,
  image: { url: `${NYC_DIVE_PATH}/opengraph-image`, alt: GAME_NAME },
});

export default async function NycDivePage() {
  const pack = await loadPack(NYC_PACK).catch((error: unknown) => {
    console.error('[nyc-dive] The New York City pack could not load:', error);
    return null;
  });
  if (pack?.kind !== 'pack' || !pack.day) {
    return (
      <DivePage
        eyebrow={null}
        title="Today’s New York walk isn’t ready. Try again in a minute."
        intro={null}
        link={null}
      />
    );
  }
  return (
    <DivePaper>
      <DiveFlow
        dive={pack}
        heading={
          <DiveHeading
            eyebrow={`New York City #${pack.day.number} · ${dayLabel(pack.day.date)}`}
            title={null}
            intro="Name NYC places few others will."
            link={{ href: PACKS_PATH, label: 'More packs' }}
          />
        }
      />
    </DivePaper>
  );
}
