import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { loadPack } from '@/features/nyc-dive/lib/source';
import { DIVE_PATH, PACKS_PATH, packPath } from '@/features/nyc-dive/model/dive';
import { DiveFlow } from '@/features/nyc-dive/ui/dive-flow';
import { DivePage } from '@/features/nyc-dive/ui/dive-page';
import { createMetadata } from '@/lib/seo/metadata';

export const revalidate = 300;

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const pack = await loadPack((await params).slug);
  if (pack?.kind !== 'pack') return {};
  return createMetadata({
    title: `${pack.title}, an NYC Deep Dive pack`,
    description: `${pack.blurb} Name places few others will, and dive deeper.`,
    canonical: packPath(pack.slug),
    image: { url: `${DIVE_PATH}/opengraph-image`, alt: 'NYC Deep Dive' },
  });
}

export default async function DivePackPage({ params }: { params: Params }) {
  const pack = await loadPack((await params).slug);
  if (pack?.kind !== 'pack') notFound();
  return (
    <DivePage
      eyebrow={`Pack · ${pack.rounds.length} questions`}
      title={pack.title}
      intro={pack.blurb}
      link={{ href: PACKS_PATH, label: 'All packs' }}
    >
      <DiveFlow dive={pack} />
    </DivePage>
  );
}
