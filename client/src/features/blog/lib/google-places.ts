import { loadGooglePlaces } from '@/shared/lib/google-maps/loader';
import { PLACES_STUBBED, stubSummary } from '@/shared/lib/google-maps/places-stub';
import { shortAddress, type PlaceSummary } from './places';

const PHOTO_MAX_WIDTH = 640;

/**
 * Only what a card shows, since Google bills by field. Asking for rating would move every
 * call to the Enterprise SKU ($20 per 1,000, 1,000 free a month) from Pro (5,000 free).
 */
const CARD_FIELDS = [
  'id',
  'displayName',
  'photos',
  'formattedAddress',
  'googleMapsURI',
  'primaryTypeDisplayName',
  'attributions',
];

export async function fetchPlaces(ids: readonly string[]): Promise<Map<string, PlaceSummary>> {
  if (PLACES_STUBBED) return new Map(ids.map((id) => [id, stubSummary(id)]));
  const { places } = await loadGooglePlaces();
  const found = await Promise.all(
    ids.map(async (id) => {
      try {
        const place = new places.Place({ id });
        await place.fetchFields({ fields: CARD_FIELDS });
        return toPlaceSummary(place).map((summary) => [id, summary] as const);
      } catch (error) {
        console.error(`[places] Couldn't load place ${id}:`, error);
        return [];
      }
    })
  );
  return new Map(found.flat());
}

/** A card needs a name and a Maps link, so places without them are dropped. */
function toPlaceSummary(place: google.maps.places.Place): PlaceSummary[] {
  if (!place.displayName || !place.googleMapsURI) return [];
  const photo = place.photos?.[0];
  return [
    {
      id: place.id,
      name: place.displayName,
      mapsUrl: place.googleMapsURI,
      type: place.primaryTypeDisplayName ?? null,
      address: place.formattedAddress ? shortAddress(place.formattedAddress) : null,
      photo: photo
        ? {
            url: photo.getURI({ maxWidth: PHOTO_MAX_WIDTH }),
            credits: photo.authorAttributions.map(({ displayName, uri }) => ({
              name: displayName,
              url: uri,
            })),
          }
        : null,
      providers: (place.attributions ?? []).flatMap(({ provider, providerURI }) =>
        provider ? [{ name: provider, url: providerURI }] : []
      ),
    },
  ];
}
