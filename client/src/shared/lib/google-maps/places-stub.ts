import type { PlaceSummary } from '@/features/blog/lib/places';

/**
 * Local test runs set NEXT_PUBLIC_PLACES_STUB=1 so the blog cards and the /nyc maps
 * answer from made-up data instead of billing a Google Place Details call per pin and per
 * card. The verify skill's up.sh sets it; production never does.
 */
export const PLACES_STUBBED = process.env.NEXT_PUBLIC_PLACES_STUB === '1';

const MIDTOWN = { lat: 40.754, lng: -73.984 };

function hash(id: string): number {
  let h = 0;
  for (const char of id) h = (h * 31 + char.charCodeAt(0)) >>> 0;
  return h;
}

/** A spot within about 3 km of Midtown that stays the same for the same ID. */
export function stubLocation(id: string): google.maps.LatLngLiteral {
  const h = hash(id);
  return {
    lat: MIDTOWN.lat + ((h % 1000) / 1000 - 0.5) * 0.05,
    lng: MIDTOWN.lng + (((h >>> 10) % 1000) / 1000 - 0.5) * 0.05,
  };
}

export function stubSummary(id: string): PlaceSummary {
  return {
    id,
    name: `Test place ${id.slice(-4)}`,
    mapsUrl: `https://www.google.com/maps/place/?q=place_id:${id}`,
    type: 'Test place',
    address: '1 Test St, New York',
    rating: { value: 4.5, count: 100 },
    photo: null,
    providers: [],
  };
}
