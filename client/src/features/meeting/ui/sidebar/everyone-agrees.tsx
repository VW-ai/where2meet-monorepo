'use client';

import { useState } from 'react';
import { Send } from 'lucide-react';
import type { Venue } from '@/entities';
import { useAuthStore } from '@/features/auth/model/auth-store';
import { isPublished } from '@/features/invitation/model/invitation';
import { agreedVenueId } from '@/features/meeting/lib/venue-list';
import { useMeetingStore } from '@/features/meeting/model/meeting-store';
import { publishErrorMessage, publishVenue } from '@/features/meeting/model/publish-venue';
import { useVotingStore } from '@/features/voting/model/voting-store';
import type { VenueWithVotes } from '@/shared/types/api';
import { cn } from '@/shared/lib/cn';
import { defineMessages, useLocale, useMessages } from '@/shared/lib/i18n';
import { BUTTON } from './venue-v2-parts';

const messages = defineMessages({
  en: {
    agreed: (place: string) => `Everyone likes ${place}`,
    pick: 'Pick it, send to the group',
    picking: 'Locking it in…',
    waiting: (name: string) => `${name} picks the final spot.`,
    waitingNoName: 'The host picks the final spot.',
  },
  zh: {
    agreed: (place: string) => `大家都喜欢${place}`,
    pick: '就定这家，发给大家',
    picking: '正在定…',
    waiting: (name: string) => `等${name}定下最后的地点。`,
    waitingNoName: '等发起人定下最后的地点。',
  },
});

function toVenue(venue: VenueWithVotes): Venue {
  return {
    id: venue.id,
    name: venue.name,
    address: venue.address ?? '',
    location: venue.location,
    types: venue.category ? [venue.category] : [],
    rating: venue.rating,
    userRatingsTotal: null,
    priceLevel: venue.priceLevel,
    openNow: null,
    photoUrl: venue.photoUrl,
  };
}

/**
 * Once everyone has liked the same place, the organizer gets the pick right here and everyone
 * else learns who decides. Groups otherwise kept liking and drifted off without a spot.
 */
export function EveryoneAgrees() {
  const t = useMessages(messages);
  const locale = useLocale();
  const event = useMeetingStore((state) => state.currentEvent);
  const stats = useVotingStore((state) => state.voteStatsByVenueId);
  const venues = useVotingStore((state) => state.voteStatistics?.venues);
  const organizerToken = useAuthStore((state) => state.organizerToken);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!event || isPublished(event)) return null;
  const agreedId = agreedVenueId(stats, event.participants);
  const venue = venues?.find((candidate) => candidate.id === agreedId);
  if (!venue) return null;

  const organizer = event.participants.find((p) => p.isOrganizer && p.name.trim());

  const pick = async () => {
    if (!organizerToken || busy) return;
    setBusy(true);
    setError(null);
    try {
      await publishVenue(event.id, toVenue(venue), organizerToken);
    } catch (err) {
      setError(publishErrorMessage(err, locale));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section
      aria-live="polite"
      className="grid gap-2 rounded-2xl bg-v2-coral-wash p-3 text-sm text-v2-ink"
    >
      <p className="font-semibold">{t.agreed(venue.name)}</p>
      {organizerToken ? (
        <button
          type="button"
          className={cn(BUTTON.ink, 'w-full')}
          disabled={busy}
          onClick={pick}
        >
          <Send aria-hidden="true" />
          <span className="truncate">{busy ? t.picking : t.pick}</span>
        </button>
      ) : (
        <p className="text-v2-ink-2">{organizer ? t.waiting(organizer.name) : t.waitingNoName}</p>
      )}
      {error && (
        <p role="alert" className="text-[12.5px] text-v2-coral-deep">
          {error}
        </p>
      )}
    </section>
  );
}
