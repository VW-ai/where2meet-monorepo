'use client';

import { useEffect, useMemo } from 'react';
import { useMeetingStore } from '@/features/meeting/model/meeting-store';
import { useUIStore } from '@/features/meeting/model/ui-store';
import { inviteDetails } from '@/features/invitation/model/invitation';
import { InvitationScreen } from '@/features/invitation/ui/invitation-screen';

export function ShareModal() {
  const open = useUIStore((s) => s.isShareModalOpen);
  const source = useUIStore((s) => s.shareSource);
  const close = useUIStore((s) => s.closeShareModal);
  const event = useMeetingStore((s) => s.currentEvent);
  const venueId = event?.publishedAt ? event.publishedVenueId : null;
  const venue = useMeetingStore((s) => (venueId ? s.venueById[venueId] : null));
  const hydrateVenue = useMeetingStore((s) => s.hydrateVenue);
  useEffect(() => {
    if (open && venueId && !venue) hydrateVenue(venueId);
  }, [open, venueId, venue, hydrateVenue]);
  const invitation = useMemo(
    () =>
      open && event && typeof window !== 'undefined'
        ? inviteDetails(event, venue ?? null, window.location.origin)
        : null,
    [event, open, venue]
  );
  if (!event || !invitation) return null;
  return (
    <InvitationScreen
      key={event.id}
      invitation={invitation}
      eventId={event.id}
      source={source}
      onClose={close}
    />
  );
}
