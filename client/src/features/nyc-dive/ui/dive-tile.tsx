import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { DIVE_PATH } from '../model/dive';

const BANDS = ['#d6edf2', '#a8d5e2', '#6fb3c9', '#3b84a1', '#1d5470'];

export function DiveTile() {
  return (
    <Link
      href={DIVE_PATH}
      className="group mt-3 flex items-center gap-4 overflow-hidden rounded-[22px] bg-[#16324a] p-4 text-white shadow-[0_2px_12px_rgba(23,37,45,0.1)] transition-[box-shadow,translate] duration-200 [transition-timing-function:cubic-bezier(.23,1,.32,1)] hover:-translate-y-1 hover:shadow-[0_12px_30px_rgba(23,37,45,0.18)] focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b73540] motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:mt-4 sm:p-5"
    >
      <span
        aria-hidden="true"
        className="flex h-16 w-9 shrink-0 flex-col overflow-hidden rounded-[10px]"
      >
        {BANDS.map((color) => (
          <span key={color} className="flex-1" style={{ backgroundColor: color }} />
        ))}
      </span>
      <span className="min-w-0 flex-1">
        <span
          className="block text-[22px] font-bold leading-none"
          style={{ fontFamily: 'var(--font-nyc-rounded)' }}
        >
          NYC Deep Dive
        </span>
        <span className="mt-1.5 block text-[14px] leading-snug text-white/80">
          Seven questions a day. Name places few others will.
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
