import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { CreateEventDTO, Event } from '@/entities';
import { useAuthStore } from '@/features/auth/model/auth-store';
import type { PlanSeed } from '@/features/landing/model/plan-seed';
import { voteForSeedPlace } from '@/features/landing/model/seed-vote';
import { eventClient, participantClient } from '@/features/meeting/api';
import { usePortalStore } from '@/features/portal/model/portal-store';
import { analyticsEvents } from '@/lib/analytics/events';

interface Organizer {
  name: string;
  address: string;
  /** Set once the address is one the map provider knows. */
  placeId: string;
}

/**
 * The server starts the organizer as a placeholder participant. Fills in what they gave and
 * resolves to whether their starting point was saved.
 */
async function saveOrganizer(
  eventId: string,
  participantId: string,
  token: string,
  { name, address, placeId }: Organizer
): Promise<boolean> {
  const details = { ...(name && { name }), ...(placeId && { address }) };
  if (Object.keys(details).length === 0) return false;
  try {
    await participantClient.update(eventId, participantId, details, token);
    if (placeId) analyticsEvents.addLocation(eventId, address);
    return !!placeId;
  } catch (error) {
    console.error('[CreateMeetup] Could not save the organizer:', error);
    // The address may not geocode. Keep the name; the meeting page asks for the address again.
    if (placeId && name) {
      await participantClient.update(eventId, participantId, { name }, token).catch(() => {});
    }
    return false;
  }
}

async function claimForAccount(event: Event, token: string) {
  try {
    const { userClient } = await import('@/features/user/api');
    await userClient.claimEvent({ eventId: event.id, participantToken: token });
  } catch (error) {
    // The meeting exists either way; it only misses from the account's list.
    console.error('[CreateMeetup] Could not claim the event:', error);
  }
}

/** Creates a meeting, plays the cat transition from `logo`, and opens the meeting page. */
export function useCreateMeetup() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const create = async (
    draft: CreateEventDTO,
    organizer: Organizer,
    seed: PlanSeed,
    logo: Element | null
  ) => {
    if (busy) return;
    setBusy(true);
    setFailed(false);
    const portal = usePortalStore.getState();
    const from = logo?.getBoundingClientRect();
    portal.start(
      from ? { left: from.left, top: from.top, width: from.width, height: from.height } : null
    );
    try {
      const event = await eventClient.create(draft);
      const { participantToken: token, organizerParticipantId: participantId } = event;
      let hasPin = false;
      let seededPlace: boolean | undefined;
      if (token && participantId) {
        const auth = useAuthStore.getState();
        auth.setOrganizerInfo(event.id, token, participantId);
        hasPin = await saveOrganizer(event.id, participantId, token, organizer);
        if (seed.placeId) {
          seededPlace = await voteForSeedPlace(event.id, participantId, token, seed.placeId);
        }
        if (auth.isAuthenticated) await claimForAccount(event, token);
      }
      analyticsEvents.createEvent(event.id, { src: seed.src, seededPlace });
      portal.created(event.id, hasPin);
      router.push(`/meet/${event.id}`);
    } catch (error) {
      console.error('[CreateMeetup] Could not create the event:', error);
      portal.fail();
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  return { create, busy, failed };
}
