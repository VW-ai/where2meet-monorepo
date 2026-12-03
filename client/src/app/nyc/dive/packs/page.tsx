import type { Metadata } from 'next';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { loadPacks } from '@/features/nyc-dive/lib/source';
import { DIVE_PATH, PACKS_PATH, packPath } from '@/features/nyc-dive/model/dive';
import { DivePage } from '@/features/nyc-dive/ui/dive-page';
import { createMetadata } from '@/lib/seo/metadata';

export const revalidate = 300;

export const metadata: Metadata = createMetadata({
  title: 'NYC Deep Dive packs: themed New York City places quizzes',
  description:
    'Themed packs of NYC Deep Dive questions about coffee, Brooklyn, the outer boroughs, nights out and museums. Name places few others will, any day.',
  canonical: PACKS_PATH,
  image: { url: `${DIVE_PATH}/opengraph-image`, alt: 'NYC Deep Dive' },
});

export default async function DivePacksPage() {
  const packs = await loadPacks();
  return (
    <DivePage
      eyebrow="Packs"
      title="Themed packs"
      intro="Play any pack, any day. Each one is a short dive on one side of the city."
      link={{ href: DIVE_PATH, label: 'Today’s dive' }}
    >
      {packs.length === 0 ? (
        <p className="text-[15px]">The packs didn’t load. Try again in a minute.</p>
      ) : (
        <ul className="grid gap-3">
          {packs.map((pack) => (
            <li key={pack.slug}>
              <Link
                href={packPath(pack.slug)}
                className="group flex items-center gap-4 rounded-[20px] bg-white p-4 shadow-[0_2px_12px_rgba(23,37,45,0.08)] transition-shadow hover:shadow-[0_8px_24px_rgba(23,37,45,0.14)] focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16324a] sm:p-5"
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-[18px] font-bold leading-tight">{pack.title}</span>
                  <span className="mt-1 block text-[14px] leading-snug text-[#5b6169]">
                    {pack.blurb}
                  </span>
                  <span className="mt-2 block text-[13px] font-semibold text-[#3b84a1]">
                    {pack.size} questions
                  </span>
                </span>
                <ChevronRight
                  size={20}
                  aria-hidden="true"
                  className="shrink-0 text-[#5b6169] transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
                />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </DivePage>
  );
}
