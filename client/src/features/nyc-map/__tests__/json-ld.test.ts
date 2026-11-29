import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse as parseYaml } from 'yaml';
import { eventJsonLd, themeItemList } from '../lib/json-ld';
import type { EventPin } from '../model/events';
import { parseTheme, type LiveTheme } from '../model/themes';

function ducks(): LiveTheme {
  const file = path.join(process.cwd(), 'src/content/nyc-themes/ducks.yaml');
  const result = parseTheme(parseYaml(readFileSync(file, 'utf8')));
  if (!result.ok || result.theme.status !== 'live') throw new Error('ducks.yaml should parse');
  return result.theme;
}

describe('themeItemList', () => {
  it('lists every place in order with its note and Google Maps link', () => {
    const theme = ducks();
    const list = themeItemList(theme) as unknown as {
      name: string;
      url: string;
      numberOfItems: number;
      itemListElement: {
        position: number;
        item: { name: string; description: string; hasMap: string };
      }[];
    };
    expect(list.name).toBe(theme.title);
    expect(list.url).toMatch(/\/nyc\/ducks$/);
    expect(list.numberOfItems).toBe(theme.places.length);
    expect(list.itemListElement.map((entry) => entry.position)).toEqual(
      theme.places.map((_, index) => index + 1)
    );
    const first = list.itemListElement[0].item;
    expect(first.name).toBe(theme.places[0].label);
    expect(first.description).toBe(theme.places[0].note);
    expect(first.hasMap).toContain(`query_place_id=${theme.places[0].placeId}`);
  });

  it('gives an empty theme an empty list', () => {
    const list = themeItemList({ ...ducks(), places: [] }) as unknown as {
      numberOfItems: number;
      itemListElement: unknown[];
    };
    expect(list.numberOfItems).toBe(0);
    expect(list.itemListElement).toEqual([]);
  });
});

describe('eventJsonLd', () => {
  const pin: EventPin = {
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
  };

  it('describes a full event with its times, place and link', () => {
    expect(eventJsonLd(pin)).toEqual({
      '@context': 'https://schema.org',
      '@type': 'Event',
      name: 'Pizza Night',
      startDate: '2026-11-29T23:00:00.000Z',
      endDate: '2026-11-30T01:00:00.000Z',
      url: 'https://engage.nyu.edu/event/1',
      eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
      eventStatus: 'https://schema.org/EventScheduled',
      isAccessibleForFree: true,
      location: {
        '@type': 'Place',
        name: 'Kimmel Center',
        address: {
          '@type': 'PostalAddress',
          addressLocality: 'New York',
          addressRegion: 'NY',
          addressCountry: 'US',
        },
        geo: { '@type': 'GeoCoordinates', latitude: 40.7298, longitude: -73.9973 },
      },
    });
  });

  it('leaves out endDate when the event has no end time', () => {
    expect(eventJsonLd({ ...pin, endsAt: null })).not.toHaveProperty('endDate');
  });
});
