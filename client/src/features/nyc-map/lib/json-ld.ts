import type { Event, ItemList, WithContext } from 'schema-dts';
import { SITE_CONFIG } from '@/lib/seo/metadata';
import type { EventPin } from '../model/events';
import { mapsUrl, themePath, type LiveTheme } from '../model/themes';

/** The theme's places as a list search engines read, each linked to its Google Maps page. */
export function themeItemList(theme: LiveTheme): WithContext<ItemList> {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: theme.title,
    description: theme.description,
    url: `${SITE_CONFIG.url}${themePath(theme)}`,
    numberOfItems: theme.places.length,
    itemListElement: theme.places.map((place, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      item: {
        '@type': 'Place',
        name: place.label,
        description: place.note,
        hasMap: mapsUrl(place),
      },
    })),
  };
}

/** One free event as a schema.org Event, for the List drawer of an event theme. */
export function eventJsonLd(pin: EventPin): WithContext<Event> {
  return {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: pin.title,
    startDate: pin.startsAt,
    ...(pin.endsAt ? { endDate: pin.endsAt } : {}),
    url: pin.url,
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    eventStatus: 'https://schema.org/EventScheduled',
    isAccessibleForFree: true,
    location: {
      '@type': 'Place',
      name: pin.venueName ?? 'New York, NY',
      // Google's Event results need an address; every event on these maps is in the city.
      address: {
        '@type': 'PostalAddress',
        addressLocality: 'New York',
        addressRegion: 'NY',
        addressCountry: 'US',
      },
      geo: { '@type': 'GeoCoordinates', latitude: pin.lat, longitude: pin.lng },
    },
  };
}
