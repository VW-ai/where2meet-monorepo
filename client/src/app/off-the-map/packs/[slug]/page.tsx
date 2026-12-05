import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { loadPack } from '@/features/nyc-dive/lib/source';
import {
  DIVE_PATH,
  GAME_NAME,
  NYC_DIVE_PATH,
  NYC_PACK,
  PACKS_PATH,
  packPath,
} from '@/features/nyc-dive/model/dive';
import { DiveFlow } from '@/features/nyc-dive/ui/dive-flow';
import { DiveHeading, DivePaper } from '@/features/nyc-dive/ui/dive-page';
import { createMetadata } from '@/lib/seo/metadata';

export const revalidate = 300;

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  if (slug === NYC_PACK) return {};
  const pack = await loadPack(slug);
  if (pack?.kind !== 'pack') return {};
  return createMetadata({
    title: `${pack.title}, an ${GAME_NAME} pack`,
    description: `${pack.blurb} Name places few others will, and go further off the map.`,
    canonical: packPath(pack.slug),
    image: { url: `${DIVE_PATH}/opengraph-image`, alt: GAME_NAME },
  });
}

export default async function DivePackPage({ params }: { params: Params }) {
  const { slug } = await params;
  if (slug === NYC_PACK) permanentRedirect(NYC_DIVE_PATH);
  const pack = await loadPack(slug);
  if (pack?.kind !== 'pack') notFound();
  return (
    <DivePaper>
      <DiveFlow
        dive={pack}
        heading={
          <DiveHeading
            eyebrow={`${pack.title} · ${pack.rounds.length} questions`}
            title={null}
            intro={pack.blurb}
            link={{ href: PACKS_PATH, label: 'All packs' }}
          />
        }
      />
    </DivePaper>
  );
}
