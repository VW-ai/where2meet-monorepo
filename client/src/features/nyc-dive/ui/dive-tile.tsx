import Image from 'next/image';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import catLogo from '@/components/cat/logo.svg';
import { GAME_NAME, NYC_DIVE_PATH } from '../model/dive';
import { Paw } from './paw';

export function DiveTile() {
  return (
    <Link
      href={NYC_DIVE_PATH}
      className="group mt-3 flex items-center gap-4 overflow-hidden rounded-[22px] bg-[#bc3942] p-4 text-white shadow-[0_2px_12px_rgba(23,37,45,0.1)] transition-[box-shadow,translate] duration-200 [transition-timing-function:cubic-bezier(.23,1,.32,1)] hover:-translate-y-1 hover:shadow-[0_12px_30px_rgba(23,37,45,0.18)] focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#21252b] motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:mt-4 sm:p-5"
    >
      <span
        aria-hidden="true"
        className="relative flex h-16 w-24 shrink-0 items-center overflow-hidden rounded-[14px] bg-[#efe9df]"
      >
        <span className="absolute inset-x-0 top-1/2 h-2 -translate-y-1/2 bg-white" />
        <span className="absolute inset-y-0 left-3 w-2 bg-white" />
        <Paw color="#e9a69e" className="absolute left-[30px] top-[22px] h-3 w-3 rotate-90" />
        <Paw color="#dd8279" className="absolute left-[42px] top-[33px] h-3 w-3 rotate-90" />
        <span className="absolute left-[54px] top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full bg-white shadow-[0_2px_6px_rgba(23,37,45,0.22)] transition-transform duration-300 group-hover:translate-x-1.5 motion-reduce:transition-none">
          <Image src={catLogo} alt="" width={23} height={23} className="h-[23px] w-[23px]" />
        </span>
      </span>
      <span className="min-w-0 flex-1">
        <span
          className="block text-[30px] font-bold leading-none"
          style={{ fontFamily: 'var(--font-nyc-hand)' }}
        >
          {GAME_NAME}
        </span>
        <span className="mt-1.5 block text-[14px] leading-snug text-white/85">
          Seven NYC questions a day. Name places few others will.
        </span>
      </span>
      <ChevronRight
        size={22}
        aria-hidden="true"
        className="shrink-0 transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
      />
    </Link>
  );
}
