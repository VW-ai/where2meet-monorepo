import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import catLogo from '@/components/cat/logo.svg';
import { loadTodayQuestion } from '@/features/nyc-dive/lib/today';
import { dayLabel, DIVE_PATH } from '@/features/nyc-dive/model/dive';
import { DiveGame } from '@/features/nyc-dive/ui/dive-game';
import { NYC_PATH } from '@/features/nyc-map/model/themes';
import { createMetadata } from '@/lib/seo/metadata';

export const revalidate = 60;

export const metadata: Metadata = createMetadata({
  title: 'NYC Deep Dive, a daily New York City places game',
  description:
    'One question a day about New York City places. Name a real spot that fits, and the fewer people who pick the same one, the deeper you dive.',
  canonical: DIVE_PATH,
  image: { url: `${DIVE_PATH}/opengraph-image`, alt: 'NYC Deep Dive' },
});

export default async function NycDivePage() {
  const question = await loadTodayQuestion();
  return (
    <div className="min-h-svh bg-[#f4f5f7] text-[#21252b]">
      <main className="mx-auto w-full max-w-xl px-4 pb-16 pt-5 sm:px-6 sm:pt-8">
        <Link
          href={NYC_PATH}
          className="inline-flex rounded-full bg-white p-1.5 shadow-[0_3px_16px_rgba(23,37,45,0.12)] focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16324a]"
        >
          <Image src={catLogo} alt="Where2Meet in NYC" width={36} height={36} className="h-9 w-9" />
        </Link>
        <p className="mt-6 text-[14px] text-[#5b6169] sm:mt-10">
          <span
            className="mr-2 text-[18px] font-bold text-[#16324a]"
            style={{ fontFamily: 'var(--font-nyc-rounded)' }}
          >
            NYC Deep Dive
          </span>
          {question && dayLabel(question.date)}
        </p>
        {question ? (
          <>
            <h1 className="mb-6 mt-2 text-[28px] font-bold leading-[1.12] tracking-[-0.6px] sm:text-[36px]">
              {question.prompt}
            </h1>
            <p className="-mt-3 mb-6 text-[15px] leading-snug text-[#5b6169]">
              The fewer people who pick your place, the deeper you dive.
            </p>
            <DiveGame question={question} />
          </>
        ) : (
          <h1 className="mt-2 text-[28px] font-bold leading-[1.12]">
            Today’s dive isn’t ready. Try again in a minute.
          </h1>
        )}
      </main>
    </div>
  );
}
