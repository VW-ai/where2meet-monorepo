'use client';

import { ExternalLink } from 'lucide-react';
import { analyticsEvents } from '@/lib/analytics/events';
import { PARTNER_NAMES, type Offer } from '@/features/blog/lib/affiliate';

const focusRing =
  'focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b73540]';

/** Partner links for a post, with the commission disclosure. Renders nothing without offers. */
export function AffiliatePicks({
  post,
  offers,
}: {
  post: string;
  offers: readonly (Offer & { href: string })[];
}) {
  if (offers.length === 0) return null;
  return (
    <aside aria-labelledby="affiliate-picks" className="mt-6">
      <h2 id="affiliate-picks" className="text-lg font-bold tracking-[-0.3px]">
        Book something to go with it
      </h2>
      <ul className="mt-3 grid gap-3">
        {offers.map((offer) => (
          <li key={offer.href}>
            <a
              href={offer.href}
              target="_blank"
              rel="sponsored noopener noreferrer"
              onClick={() => analyticsEvents.affiliateClick(offer.partner, post, offer.target)}
              className={`group flex items-start gap-3 rounded-[20px] bg-white p-4 shadow-[0_4px_24px_rgba(23,37,45,0.08)] ${focusRing}`}
            >
              <span className="min-w-0 flex-1">
                <span className="block font-semibold leading-snug text-[#21252b] group-hover:text-[#bc3942]">
                  {offer.title}
                </span>
                <span className="mt-0.5 block text-sm leading-snug text-[#666b73]">
                  {offer.blurb}
                </span>
                <span className="mt-1 block text-xs text-[#666b73]">
                  On {PARTNER_NAMES[offer.partner]}
                </span>
              </span>
              <ExternalLink size={18} aria-hidden="true" className="mt-1 shrink-0 text-[#c83f49]" />
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-[#666b73]">
        Where2Meet may earn a commission when you book through these links.
      </p>
    </aside>
  );
}
