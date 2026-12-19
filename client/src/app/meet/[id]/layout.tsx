import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import type { Event, Venue } from '@/entities';
import { createMeetingPageMetadata, SITE_CONFIG } from '@/lib/seo/metadata';
import { invitationFor, isPublished, shareText } from '@/features/invitation/model/invitation';
import { findPoster } from '@/features/poster/model/posters';
import { eventClient, venueClient } from '@/features/meeting/api';
import { isMissingEvent } from '@/features/meeting/lib/is-missing-event';
import { meetingWhen } from '@/shared/lib/meeting-times';
import { forwardedClientHeaders } from '@/lib/api/forwarded-client';

type EventLookup =
  | { status: 'found'; event: Event }
  | { status: 'not-found' }
  | { status: 'error'; error: unknown };

/**
 * Load the event once per request (React `cache` dedupes the call between
 * generateMetadata and the layout render).
 *
 * A missing event or a malformed ID is a definitive "no such meeting"; any
 * other failure (backend down, 5xx) is reported separately so the page can
 * still render with fallback metadata instead of turning an outage into 404s.
 */
const lookupEvent = cache(async (id: string): Promise<EventLookup> => {
  const init = { headers: forwardedClientHeaders(await headers()) };
  try {
    return { status: 'found', event: await eventClient.get(id, init) };
  } catch (error) {
    if (isMissingEvent(error)) {
      return { status: 'not-found' };
    }
    return { status: 'error', error };
  }
});

/** The published venue, or null when it cannot be loaded, so the page keeps its draft text. */
const lookupVenue = cache(
  async (id: string): Promise<Venue | null> =>
    venueClient.get(id, { headers: forwardedClientHeaders(await headers()) }).catch(() => null)
);

/**
 * Generate dynamic metadata for meeting pages
 *
 * Strategy: noindex but follow
 * - noindex: Prevents spam event pages from diluting site authority
 * - follow: Allows Google to crawl for Open Graph data (enables social sharing)
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const lookup = await lookupEvent(id);

  if (lookup.status === 'not-found') {
    notFound();
  }

  if (lookup.status === 'error') {
    // Fallback metadata if event can't be loaded
    console.error('[Meeting Layout] Failed to load event for metadata:', lookup.error);
    return createMeetingPageMetadata({
      title: 'Meeting Event',
      description: 'Plan your group meeting with Where2Meet. Find the perfect spot for everyone.',
    });
  }

  const { event } = lookup;
  const when = event.meetingTime ? meetingWhen(event.meetingTime, event.meetingTimeZone) : null;
  const invitation = isPublished(event)
    ? invitationFor(event, await lookupVenue(event.publishedVenueId), SITE_CONFIG.url)
    : null;

  return createMeetingPageMetadata({
    title: `${event.title} - Meeting Planner`,
    description: invitation?.venue
      ? shareText(invitation)
      : `Join the meeting "${event.title}"${when ? ` on ${when}` : ''}. Add your location and vote on the best venue.`,
    canonical: `/meet/${id}`,
    image:
      invitation || findPoster(event.poster)
        ? { url: `/meet/${id}/invite.png`, alt: `Invitation for ${event.title}` }
        : undefined,
  });
}

/**
 * The layout (not just generateMetadata) decides whether the event exists.
 * Metadata is streamed after the HTML shell for regular browsers, so a
 * notFound() raised only from generateMetadata would still answer with a
 * 200 status: a soft 404. Throwing from the layout, which is part of the
 * shell, produces a real 404 response.
 */
export default async function MeetLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const lookup = await lookupEvent(id);

  if (lookup.status === 'not-found') {
    notFound();
  }

  return children;
}
