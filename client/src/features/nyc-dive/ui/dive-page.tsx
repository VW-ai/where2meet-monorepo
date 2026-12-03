import type { ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import catLogo from '@/components/cat/logo.svg';
import { NYC_PATH } from '@/features/nyc-map/model/themes';

const focusRing =
  'focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16324a]';

export function DivePage({
  eyebrow,
  title,
  intro,
  link,
  children,
}: {
  eyebrow: string | null;
  title: string;
  intro: string | null;
  link: { href: string; label: string } | null;
  children?: ReactNode;
}) {
  return (
    <div className="min-h-svh bg-[#f4f5f7] text-[#21252b]">
      <main className="mx-auto w-full max-w-xl px-4 pb-16 pt-5 sm:px-6 sm:pt-8">
        <Link
          href={NYC_PATH}
          className={`inline-flex rounded-full bg-white p-1.5 shadow-[0_3px_16px_rgba(23,37,45,0.12)] ${focusRing}`}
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
          {eyebrow}
        </p>
        <h1 className="mt-2 text-[28px] font-bold leading-[1.12] tracking-[-0.6px] sm:text-[34px]">
          {title}
        </h1>
        {intro && <p className="mt-2 text-[15px] leading-snug text-[#5b6169]">{intro}</p>}
        {link && (
          <Link
            href={link.href}
            className={`mt-2 inline-flex items-center gap-1 rounded-md text-[14px] font-semibold text-[#3b84a1] hover:underline ${focusRing}`}
          >
            {link.label}
            <ChevronRight size={16} aria-hidden="true" />
          </Link>
        )}
        <div className="mt-6">{children}</div>
      </main>
    </div>
  );
}
