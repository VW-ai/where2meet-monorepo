import { describe, expect, it } from 'vitest';
import { eventPins, formatWhen, inRange } from '../model/events';

// 2026-11-29 10:00 in New York.
const NOW = new Date('2026-11-29T15:00:00Z');

function row(overrides: Record<string, unknown> = {}) {
  return {
    id: 'e1',
    kind: 'free-food',
    audience: 'affiliates',
    title: 'Pizza Night',
    startsAt: '2026-11-29T23:00:00.000Z',
    endsAt: '2026-11-30T01:00:00.000Z',
    venueName: 'Kimmel Center',
    placeId: null,
    lat: 40.7298,
    lng: -73.9973,
    url: 'https://engage.nyu.edu/event/1',
    source: 'nyu-events',
    ...overrides,
  };
}

describe('eventPins', () => {
  it('maps a row to a pin, with affiliates events marked NYU only', () => {
    expect(eventPins([row(), row({ id: 'e2', audience: 'public' })], NOW)).toEqual([
      {
        id: 'e1',
        title: 'Pizza Night',
        venueName: 'Kimmel Center',
        placeId: null,
        lat: 40.7298,
        lng: -73.9973,
        startsAt: '2026-11-29T23:00:00.000Z',
        endsAt: '2026-11-30T01:00:00.000Z',
        url: 'https://engage.nyu.edu/event/1',
        source: 'nyu-events',
        nyuOnly: true,
      },
      expect.objectContaining({ id: 'e2', nyuOnly: false }),
    ]);
  });

  it('drops an event that has ended, and one with no end once it starts', () => {
    const pins = eventPins(
      [
        row({ id: 'ended', startsAt: '2026-11-29T13:00:00Z', endsAt: '2026-11-29T14:00:00Z' }),
        row({ id: 'running', startsAt: '2026-11-29T14:00:00Z', endsAt: '2026-11-29T16:00:00Z' }),
        row({ id: 'started-no-end', startsAt: '2026-11-29T14:30:00Z', endsAt: null }),
      ],
      NOW
    );
    expect(pins.map((pin) => pin.id)).toEqual(['running']);
  });

  it('drops a row with no coordinates', () => {
    expect(eventPins([row({ lat: null, lng: null })], NOW)).toEqual([]);
  });
});

describe('inRange', () => {
  it('counts a late evening event in New York as today, though it is tomorrow in UTC', () => {
    const pins = eventPins(
      [
        row({ id: 'tonight', startsAt: '2026-11-30T03:30:00Z', endsAt: null }),
        row({ id: 'tomorrow', startsAt: '2026-11-30T15:00:00Z', endsAt: null }),
        row({ id: 'next-month', startsAt: '2026-12-10T15:00:00Z', endsAt: null }),
      ],
      NOW
    );
    expect(inRange(pins, 'today', NOW).map((pin) => pin.id)).toEqual(['tonight']);
    expect(inRange(pins, 'week', NOW).map((pin) => pin.id)).toEqual(['tonight', 'tomorrow']);
  });
});

describe('formatWhen', () => {
  it('names the day and the New York time range', () => {
    expect(formatWhen(row(), NOW)).toBe('Today, 6:00 PM – 8:00 PM');
    expect(formatWhen(row({ startsAt: '2026-12-02T23:00:00Z', endsAt: null }), NOW)).toBe(
      'Wed, Dec 2, 6:00 PM'
    );
  });
});
