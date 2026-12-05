import type { Metadata } from 'next';
import { loadTodayDive } from '@/features/nyc-dive/lib/source';
import { dayLabel, DIVE_PATH, GAME_NAME, PACKS_PATH } from '@/features/nyc-dive/model/dive';
import { DiveFlow } from '@/features/nyc-dive/ui/dive-flow';
import { DiveHeading, DivePage, DivePaper } from '@/features/nyc-dive/ui/dive-page';
import { createMetadata } from '@/lib/seo/metadata';

export const revalidate = 60;

export const metadata: Metadata = createMetadata({
  title: `${GAME_NAME}, a daily places game for the whole world`,
  description:
    'Seven questions a day about places around the world: beaches, castles, museums, shrines and the countries that host them. Name a real one that fits. The fewer people who pick it, the further off the map you go.',
  canonical: DIVE_PATH,
  image: { url: `${DIVE_PATH}/opengraph-image`, alt: GAME_NAME },
});

export default async function OffTheMapPage() {
  const dive = await loadTodayDive();
  if (dive?.kind !== 'daily') {
    return (
      <DivePage
        eyebrow={null}
        title="Today’s walk isn’t ready. Try again in a minute."
        intro={null}
        link={null}
      />
    );
  }
  return (
    <DivePaper>
      <DiveFlow
        dive={dive}
        heading={
          <DiveHeading
            eyebrow={`#${dive.number} · ${dayLabel(dive.date)}`}
            title={null}
            intro="Name places few others will."
            link={{ href: PACKS_PATH, label: 'Themed packs' }}
          />
        }
      />
    </DivePaper>
  );
}
