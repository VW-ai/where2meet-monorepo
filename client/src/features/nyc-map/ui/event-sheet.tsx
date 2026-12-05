'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Clock, ExternalLink, MapPin, Navigation } from 'lucide-react';
import { StructuredData } from '@/components/seo/structured-data';
import { planHref } from '@/features/landing/model/plan-seed';
import { loadGooglePlaces } from '@/shared/lib/google-maps/loader';
import { eventJsonLd } from '../lib/json-ld';
import { findVenuePlace } from '../lib/venue-place';
import { formatWhen, sourceName, type EventPin } from '../model/events';
import { themeSource, type LiveTheme } from '../model/themes';
import { ThemeIcon } from './icons';
import { Sheet, focusRing } from './place-sheet';

/** NYU's violet, so the badge reads as the school's and not the theme's. */
export const NYU_BADGE = 'bg-[#57068c] text-white';

export function NyuBadge() {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[12px] font-bold leading-4 ${NYU_BADGE}`}
    >
      NYU only
    </span>
  );
}

/** One event's card: when, where, its source, and a plan link that carries all three. */
export function EventSheet({
  theme,
  pin,
  now,
  onClose,
}: {
  theme: LiveTheme;
  pin: EventPin;
  now: Date;
  onClose: () => void;
}) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [placeId, setPlaceId] = useState<string | null>(pin.placeId);

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
    setPlaceId(pin.placeId);
    let active = true;
    loadGooglePlaces()
      .then((maps) => findVenuePlace(maps, pin))
      .then((id) => active && setPlaceId(id))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [pin]);

  // Without a place to vote for, the venue rides along in the plan's name.
  const title = placeId || !pin.venueName ? pin.title : `${pin.title} at ${pin.venueName}`;
  return (
    <Sheet label={pin.title} onClose={onClose}>
      <div className="grid gap-3 px-4 pb-5 pt-4 md:pt-5">
        <div>
          {pin.nyuOnly && (
            <div className="mb-2">
              <NyuBadge />
            </div>
          )}
          <h2
            ref={headingRef}
            tabIndex={-1}
            className="pr-8 font-bold leading-[1.12] text-balance focus:outline-none"
            style={{ fontFamily: 'var(--display)', fontSize: 'calc(23px * var(--display-scale))' }}
          >
            {pin.title}
          </h2>
          <p className="mt-2 flex items-center gap-2 text-[15px] font-semibold">
            <Clock size={16} aria-hidden="true" className="shrink-0 text-[var(--accent)]" />
            {formatWhen(pin, now)}
          </p>
          {pin.venueName && (
            <p className="mt-1 flex items-center gap-2 text-[15px] text-[var(--muted)]">
              <MapPin size={16} aria-hidden="true" className="shrink-0" />
              {pin.venueName}
            </p>
          )}
        </div>
        {pin.nyuOnly && (
          <p className="rounded-2xl bg-[var(--soft)] px-3 py-2.5 text-[14px] leading-snug">
            Listed for NYU students and staff. You may need an NYU ID to get in.
          </p>
        )}
        <Link
          href={planHref({
            title,
            placeId: placeId ?? undefined,
            src: themeSource(theme),
            time: pin.startsAt,
          })}
          className={`mt-1 inline-flex min-h-12 items-center justify-center rounded-[14px] bg-[var(--accent)] px-4 text-center text-[15px] font-semibold text-[var(--accent-ink)] transition-[filter] hover:brightness-95 ${focusRing}`}
        >
          Plan with friends in Where2Meet
        </Link>
        <div className="grid grid-cols-2 gap-2">
          <a
            href={pin.url}
            target="_blank"
            rel="noopener"
            className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-[14px] bg-[#f1f2f4] px-3 text-sm font-semibold text-[var(--ink)] hover:bg-[#e8eaed] ${focusRing}`}
          >
            <ExternalLink size={15} aria-hidden="true" />
            {sourceName(pin.source)}
            <span className="sr-only"> (opens the event listing in a new tab)</span>
          </a>
          <a
            href={`https://www.google.com/maps/dir/?${new URLSearchParams({ api: '1', destination: `${pin.lat},${pin.lng}` })}`}
            target="_blank"
            rel="noopener"
            className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-[14px] bg-[#f1f2f4] px-3 text-sm font-semibold text-[var(--ink)] hover:bg-[#e8eaed] ${focusRing}`}
          >
            <Navigation size={15} aria-hidden="true" />
            Directions
            <span className="sr-only"> (opens Google Maps in a new tab)</span>
          </a>
        </div>
      </div>
    </Sheet>
  );
}

/**
 * Every event in the range, each with its schema.org Event. Like the place list, it
 * renders on the server, hidden until the List button opens it.
 */
export function EventListSheet({
  theme,
  pins,
  now,
  open,
  onClose,
  onSelect,
}: {
  theme: LiveTheme;
  pins: readonly EventPin[];
  now: Date;
  open: boolean;
  onClose: () => void;
  onSelect: (id: string) => void;
}) {
  const list = (
    <div className="px-2 pb-4 pt-3 md:pt-4">
      <h2 className="px-3 pb-1 pr-12 text-[17px] font-bold">
        {pins.length} {pins.length === 1 ? 'event' : 'events'}
      </h2>
      <ul className="grid gap-0.5">
        {pins.map((pin) => (
          <li key={pin.id}>
            <StructuredData data={eventJsonLd(pin)} />
            <button
              type="button"
              onClick={() => onSelect(pin.id)}
              className={`grid w-full cursor-pointer grid-cols-[30px_minmax(0,1fr)] items-center gap-3 rounded-2xl px-3 py-2.5 text-left hover:bg-[var(--soft)] ${focusRing}`}
            >
              <ThemeIcon
                name={theme.marker}
                fill={theme.palette.pin}
                detail={theme.palette.pinDetail}
                className="h-[30px] w-[30px]"
              />
              <span className="min-w-0">
                <span className="block text-[15px] font-semibold leading-snug">{pin.title}</span>
                <span className="block text-[13px] leading-snug text-[var(--muted)]">
                  {formatWhen(pin, now)}
                  {pin.venueName && ` · ${pin.venueName}`}
                </span>
                {pin.nyuOnly && (
                  <span className="mt-1 block">
                    <NyuBadge />
                  </span>
                )}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
  return open ? (
    <Sheet label={`${theme.title}, list`} onClose={onClose}>
      {list}
    </Sheet>
  ) : (
    <div hidden>{list}</div>
  );
}
