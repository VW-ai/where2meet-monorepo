import type { ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import catLogo from '@/components/cat/logo.svg';
import { NYC_PATH } from '@/features/nyc-map/model/themes';
import { GAME_NAME } from '../model/dive';

export const focusRing =
  'focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#21252b]';

export function CatLink() {
  return (
    <Link
      href={NYC_PATH}
      className={`inline-flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-[0_3px_16px_rgba(23,37,45,0.12)] ${focusRing}`}
    >
      <Image src={catLogo} alt="Where2Meet in NYC" width={32} height={32} className="h-8 w-8" />
    </Link>
  );
}

export function DivePaper({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-svh overflow-x-clip bg-[#fbf8f3] text-[#21252b]">
      <main className="mx-auto w-full max-w-xl px-4 pb-16 sm:px-6">{children}</main>
    </div>
  );
}

export function DiveHeading({
  eyebrow,
  title,
  intro,
  link,
}: {
  eyebrow: string | null;
  title: string | null;
  intro: string | null;
  link: { href: string; label: string } | null;
}) {
  const Name = title ? 'span' : 'h1';
  return (
    <div className="pt-1 sm:pt-3">
      <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1 text-[14px] text-[#5b6169]">
        <Name
          className="text-[32px] font-bold leading-none text-[#21252b]"
          style={{ fontFamily: 'var(--font-nyc-hand)' }}
        >
          {GAME_NAME}
        </Name>
        {eyebrow}
      </div>
      {title && (
        <h1 className="mt-3 text-[28px] font-bold leading-[1.12] tracking-[-0.6px] sm:text-[34px]">
          {title}
        </h1>
      )}
      {(intro || link) && (
        <p className="mt-1.5 text-[14px] leading-snug text-[#5b6169]">
          {intro}
          {link && (
            <Link
              href={link.href}
              className={`ml-1 inline-flex items-center gap-0.5 rounded-md font-semibold text-[#bc3942] hover:underline ${focusRing}`}
            >
              {link.label}
              <ChevronRight size={15} aria-hidden="true" />
            </Link>
          )}
        </p>
      )}
    </div>
  );
}

export function DivePage({
  eyebrow,
  title,
  intro,
  link,
  children,
}: {
  eyebrow: string | null;
  title: string | null;
  intro: string | null;
  link: { href: string; label: string } | null;
  children?: ReactNode;
}) {
  return (
    <DivePaper>
      <div className="py-3">
        <CatLink />
      </div>
      <DiveHeading eyebrow={eyebrow} title={title} intro={intro} link={link} />
      <div className="mt-6">{children}</div>
    </DivePaper>
  );
}
