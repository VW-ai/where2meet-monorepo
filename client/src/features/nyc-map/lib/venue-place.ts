import { PLACES_STUBBED } from '@/shared/lib/google-maps/places-stub';
import type { EventPin } from '../model/events';
import { isPlaceId } from '../model/themes';

/** A match farther than this from the event's own coordinates is some other building. */
const MAX_METERS = 250;

/** Place IDs found per event, kept for the visit so reopening a card asks Google once. */
const found = new Map<string, string | null>();

/**
 * The Google place ID of an event's venue, so a plan link can vote for it. Events come
 * with a venue name and coordinates but rarely an ID, so this asks Google once per event
 * and accepts only a match near the coordinates.
 */
export async function findVenuePlace(
  maps: typeof google.maps,
  pin: EventPin
): Promise<string | null> {
  if (pin.placeId) return pin.placeId;
  if (!pin.venueName || PLACES_STUBBED) return null;
  if (found.has(pin.id)) return found.get(pin.id)!;
  let id: string | null = null;
  try {
    const location = { lat: pin.lat, lng: pin.lng };
    const { places } = await maps.places.Place.searchByText({
      textQuery: pin.venueName,
      fields: ['id', 'location'],
      locationBias: { center: location, radius: MAX_METERS },
      maxResultCount: 1,
    });
    const place = places[0];
    if (
      place?.location &&
      isPlaceId(place.id) &&
      maps.geometry.spherical.computeDistanceBetween(place.location, location) <= MAX_METERS
    ) {
      id = place.id;
    }
  } catch (error) {
    console.error(`[nyc-map] Couldn't find the venue of event ${pin.id}:`, error);
  }
  found.set(pin.id, id);
  return id;
}
