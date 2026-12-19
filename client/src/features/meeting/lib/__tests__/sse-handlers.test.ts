import fc from 'fast-check';
import { handleSSEEvent, handleSSEMessage } from '@/features/meeting/lib/sse-handlers';
import { useMeetingStore } from '@/features/meeting/model/meeting-store';
import type { Event } from '@/entities/event/types';
import type { EventUpdatedPayload, SSEEventData } from '@/shared/types/sse';

const EVENT: Event = {
  id: 'evt_1',
  title: 'Friday dinner',
  meetingTime: '2026-10-17T00:00:00.000Z',
  meetingTimeZone: 'America/New_York',
  createdAt: '2026-10-16T12:00:00.000Z',
  updatedAt: '2026-10-16T12:00:00.000Z',
  participants: [],
  mec: null,
  publishedVenueId: null,
  publishedAt: null,
  settings: { allowParticipantsAfterPublish: true },
};

// What useEventStream passes on: the server's event:updated payload plus the connection's eventId.
function eventUpdated(event: Partial<EventUpdatedPayload['event']> & { id: string }): SSEEventData {
  return {
    type: 'event:updated',
    data: {
      eventId: 'evt_1',
      event: {
        title: EVENT.title,
        meetingTime: EVENT.meetingTime,
        meetingTimeZone: EVENT.meetingTimeZone,
        publishedAt: null,
        publishedVenueId: null,
        ...event,
      },
    },
  };
}

describe('event:updated', () => {
  beforeEach(() => useMeetingStore.getState().setCurrentEvent({ ...EVENT }));

  it('shows the new title and time another person saved', () => {
    handleSSEEvent(
      eventUpdated({
        id: 'evt_1',
        title: 'Friday dinner, moved',
        meetingTime: '2026-10-17T01:30:00.000Z',
      })
    );
    const current = useMeetingStore.getState().currentEvent;
    expect([current?.title, current?.meetingTime, current?.updatedAt]).toEqual([
      'Friday dinner, moved',
      '2026-10-17T01:30:00.000Z',
      '2026-10-16T12:00:00.000Z',
    ]);
  });

  it('shows the zone saved with a new time', () => {
    handleSSEEvent(
      eventUpdated({
        id: 'evt_1',
        meetingTime: '2026-10-17T01:00:00.000Z',
        meetingTimeZone: 'America/Los_Angeles',
      })
    );
    const current = useMeetingStore.getState().currentEvent;
    expect([current?.meetingTime, current?.meetingTimeZone]).toEqual([
      '2026-10-17T01:00:00.000Z',
      'America/Los_Angeles',
    ]);
  });

  it('shows a cleared time', () => {
    handleSSEEvent(eventUpdated({ id: 'evt_1', meetingTime: null }));
    expect(useMeetingStore.getState().currentEvent?.meetingTime).toBeNull();
  });

  it('shows an unpublish from another tab', () => {
    useMeetingStore.getState().setCurrentEvent({
      ...EVENT,
      publishedVenueId: 'venue_1',
      publishedAt: '2026-10-16T13:00:00.000Z',
    });
    handleSSEEvent(eventUpdated({ id: 'evt_1', publishedAt: null, publishedVenueId: null }));
    const current = useMeetingStore.getState().currentEvent;
    expect([current?.publishedAt, current?.publishedVenueId]).toEqual([null, null]);
  });

  it('ignores an update for another meeting', () => {
    handleSSEEvent(eventUpdated({ id: 'evt_2', title: 'Someone else' }));
    expect(useMeetingStore.getState().currentEvent?.title).toBe('Friday dinner');
  });
});

// The saved event as the server broadcasts it (server/src/types/sse.ts), for this meeting or another.
const isoTime = fc
  .date({ min: new Date('2020-01-01'), max: new Date('2035-01-01'), noInvalidDate: true })
  .map((date) => date.toISOString());
const savedEvent = (published: boolean) =>
  fc.record({
    id: fc.constantFrom('evt_1', 'evt_2'),
    title: fc.string({ minLength: 1, maxLength: 40 }),
    meetingTime: fc.option(isoTime),
    meetingTimeZone: fc.option(fc.constantFrom('America/New_York', 'Asia/Shanghai', 'UTC')),
    publishedAt: published ? isoTime : fc.option(isoTime),
    publishedVenueId: published
      ? fc.string({ minLength: 1 })
      : fc.option(fc.string({ minLength: 1 })),
  });

function receive(type: string, payload: unknown) {
  handleSSEMessage({ event: type, data: JSON.stringify(payload), id: '' }, 'evt_1');
}

describe('server-shaped payloads, any content', () => {
  it('#73: event:updated shows the saved fields, keeps updatedAt, and ignores other meetings', () => {
    fc.assert(
      fc.property(savedEvent(false), (event) => {
        useMeetingStore.getState().setCurrentEvent({ ...EVENT });
        receive('event:updated', { event });
        const current = useMeetingStore.getState().currentEvent;
        if (event.id !== EVENT.id) {
          expect(current).toEqual(EVENT);
          return;
        }
        expect(current).toEqual({
          ...EVENT,
          title: event.title,
          meetingTime: event.meetingTime,
          meetingTimeZone: event.meetingTimeZone,
          publishedAt: event.publishedAt,
          publishedVenueId: event.publishedVenueId,
        });
      })
    );
  });

  it('2fac959: event:published reads the nested event and ignores other meetings', () => {
    const venue = { id: 'venue_1', name: 'Joe’s Pizza', address: null, lat: 40.73, lng: -73.99 };
    fc.assert(
      fc.property(savedEvent(true), (event) => {
        useMeetingStore.getState().setCurrentEvent({ ...EVENT });
        receive('event:published', { event, venue });
        const current = useMeetingStore.getState().currentEvent;
        if (event.id !== EVENT.id) {
          expect(current).toEqual(EVENT);
          return;
        }
        expect([current?.publishedAt, current?.publishedVenueId]).toEqual([
          event.publishedAt,
          event.publishedVenueId,
        ]);
      })
    );
  });
});
