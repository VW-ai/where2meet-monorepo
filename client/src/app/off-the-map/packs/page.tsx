import type { Metadata } from 'next';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { loadPacks } from '@/features/nyc-dive/lib/source';
import { DIVE_PATH, GAME_NAME, PACKS_PATH, packPath } from '@/features/nyc-dive/model/dive';
import { DivePage } from '@/features/nyc-dive/ui/dive-page';
import { PackCover } from '@/features/nyc-dive/ui/pack-cover';
import { createMetadata } from '@/lib/seo/metadata';

export const revalidate = 300;

export const metadata: Metadata = createMetadata({
  title: `${GAME_NAME} packs: themed places quizzes`,
  description: `Themed packs of ${GAME_NAME} questions: seven New York City questions a day, plus packs on NYC coffee, Brooklyn, the outer boroughs, nights out and museums. Name places few others will.`,
  canonical: PACKS_PATH,
  image: { url: `${DIVE_PATH}/opengraph-image`, alt: GAME_NAME },
});

export default async function DivePacksPage() {
  const packs = await loadPacks();
  return (
    <DivePage
      eyebrow={null}
      title="Themed packs"
      intro="Play any pack, any day. Each one is a short walk through one side of a city."
      link={{ href: DIVE_PATH, label: 'Today’s walk' }}
    >
      {packs.length === 0 ? (
        <p className="text-[15px]">The packs didn’t load. Try again in a minute.</p>
      ) : (
        <ul className="grid gap-3">
          {packs.map((pack) => (
            <li key={pack.slug}>
              <Link
                href={packPath(pack.slug)}
                className="group flex items-center gap-3.5 rounded-[20px] bg-white p-3 shadow-[0_2px_12px_rgba(23,37,45,0.08)] transition-[box-shadow,translate,scale] duration-200 hover:-translate-y-0.5 hover:shadow-[0_8px_24px_rgba(23,37,45,0.14)] active:scale-[0.98] motion-reduce:transition-none motion-reduce:hover:translate-y-0 focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#21252b] sm:p-5"
              >
                <PackCover
                  slug={pack.slug}
                  className="h-[78px] w-[104px] shrink-0 self-center overflow-hidden rounded-[14px] sm:h-[90px] sm:w-[120px]"
                />
                <span className="min-w-0 flex-1">
                  <span className="block text-[18px] font-bold leading-tight">{pack.title}</span>
                  <span className="mt-1 block text-[14px] leading-snug text-[#5b6169]">
                    {pack.blurb}
                  </span>
                  <span className="mt-2 block text-[13px] font-semibold text-[#bc3942]">
                    {pack.daily ? `${pack.size} new questions a day` : `${pack.size} questions`}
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
