import fc from 'fast-check';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Event, Venue } from '@/entities';
import { eventClient } from '@/features/meeting/api';
import { useMeetingStore } from '@/features/meeting/model/meeting-store';
import { useUIStore } from '@/features/meeting/model/ui-store';
import { useVotingStore } from '@/features/voting/model/voting-store';
import { useSignInNudge } from '@/features/auth/model/sign-in-nudge';
import { analyticsEvents } from '@/lib/analytics/events';
import { APIError } from '@/lib/api/client';
import { publishErrorMessage, publishVenue } from '../publish-venue';

const VENUE: Venue = {
  id: 'venue-1',
  name: 'Kettle Room',
  address: '31-08 Queens Plaza',
  location: { lat: 40.75, lng: -73.94 },
  types: ['cafe'],
  rating: null,
  userRatingsTotal: null,
  priceLevel: null,
  openNow: null,
  photoUrl: null,
};
const PUBLISHED = { id: 'event-1', publishedVenueId: 'venue-1' } as Event;

describe('publishVenue', () => {
  const voteForVenue = vi.fn();
  const publish = vi.spyOn(eventClient, 'publish');
  const tracked = vi.spyOn(analyticsEvents, 'publishMeeting');

  beforeEach(() => {
    voteForVenue.mockReset().mockResolvedValue(undefined);
    publish.mockReset().mockResolvedValue(PUBLISHED);
    useVotingStore.setState({ voteForVenue, hasVotedFor: () => false });
    useUIStore.setState({ activeView: 'participant', isShareModalOpen: false });
    useMeetingStore.setState({ currentEvent: null });
    useSignInNudge.setState({ phase: { status: 'idle' } });
    tracked.mockReset();
  });

  it('likes the venue, publishes it, and opens the invitation card', async () => {
    await publishVenue('event-1', VENUE, 'token');

    expect(voteForVenue).toHaveBeenCalledWith('event-1', 'venue-1', {
      name: 'Kettle Room',
      address: '31-08 Queens Plaza',
      lat: 40.75,
      lng: -73.94,
      category: 'cafe',
      rating: undefined,
      priceLevel: undefined,
      photoUrl: undefined,
    });
    expect(publish).toHaveBeenCalledWith('event-1', 'venue-1', 'token');
    expect(useMeetingStore.getState().currentEvent).toBe(PUBLISHED);
    expect(useUIStore.getState().activeView).toBe('venue');
    expect(useUIStore.getState().isShareModalOpen).toBe(true);
    expect(tracked).toHaveBeenCalledWith('event-1', 'venue-1');
    // Picking is a moment worth saving, so it asks a signed-out organizer once the card closes
    expect(useSignInNudge.getState().phase).toEqual({ status: 'pending', trigger: 'pick' });
  });

  it('does not vote twice', async () => {
    useVotingStore.setState({ hasVotedFor: () => true });
    await publishVenue('event-1', VENUE, 'token');
    expect(voteForVenue).not.toHaveBeenCalled();
    expect(publish).toHaveBeenCalledTimes(1);
  });

  it('still publishes when the vote fails', async () => {
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {});
    voteForVenue.mockRejectedValue(new Error('vote down'));
    await publishVenue('event-1', VENUE, 'token');
    expect(publish).toHaveBeenCalledTimes(1);
    logged.mockRestore();
  });

  it('leaves the event alone when publishing fails', async () => {
    publish.mockRejectedValue(new APIError(409, 'EVENT_ALREADY_PUBLISHED', 'no'));
    await expect(publishVenue('event-1', VENUE, 'token')).rejects.toThrow();
    expect(useMeetingStore.getState().currentEvent).toBeNull();
    expect(useUIStore.getState().activeView).toBe('participant');
    expect(useUIStore.getState().isShareModalOpen).toBe(false);
  });

  it('223e23a/334e4cb/16d7892: publishes once, after a vote only when not yet voted, whatever the vote does', async () => {
    const voteOutcome = fc.oneof(
      fc.constant(null),
      fc.constant(new APIError(409, 'CONFLICT', 'already voted')),
      fc
        .integer({ min: 400, max: 599 })
        .filter((status) => status !== 409)
        .map((status) => new APIError(status, 'ERROR', 'vote failed')),
      fc.constant(new TypeError('Failed to fetch'))
    );
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {});

    await fc.assert(
      fc.asyncProperty(
        fc.boolean(),
        voteOutcome,
        fc.uuid(),
        async (alreadyVoted, voteError, publishedId) => {
          const calls: string[] = [];
          const published = { id: publishedId, publishedVenueId: VENUE.id } as Event;
          voteForVenue.mockReset().mockImplementation(async () => {
            calls.push('vote');
            if (voteError) throw voteError;
          });
          publish.mockReset().mockImplementation(async () => {
            calls.push('publish');
            return published;
          });
          useVotingStore.setState({ voteForVenue, hasVotedFor: () => alreadyVoted });
          useMeetingStore.setState({ currentEvent: null });

          await publishVenue('event-1', VENUE, 'token');

          expect(calls).toEqual(alreadyVoted ? ['publish'] : ['vote', 'publish']);
          expect(publish).toHaveBeenCalledTimes(1);
          expect(useMeetingStore.getState().currentEvent).toBe(published);
        }
      )
    );
    logged.mockRestore();
  });
});

describe('publishErrorMessage', () => {
  it('explains the cases a person can act on', () => {
    expect(publishErrorMessage(new APIError(409, 'EVENT_ALREADY_PUBLISHED', 'x'), 'en')).toBe(
      'This event has already been published.'
    );
    expect(publishErrorMessage(new APIError(400, 'VALIDATION_ERROR', 'x'), 'zh')).toBe(
      '无法核实所选地点，请换一个地点试试。'
    );
  });

  it('shows other API messages as they are, and a generic line for anything else', () => {
    expect(publishErrorMessage(new APIError(429, 'RATE_LIMIT', 'Rate limited'), 'en')).toBe(
      'Rate limited'
    );
    expect(publishErrorMessage(new Error('boom'), 'en')).toBe(
      'An unexpected error occurred. Please try again.'
    );
  });
});
