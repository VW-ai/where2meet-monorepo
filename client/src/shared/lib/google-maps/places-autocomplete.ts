/**
 * Google Places Autocomplete Service
 *
 * Provides autocomplete suggestions for addresses and venues
 */

import { loadGooglePlaces } from './loader';
import { PLACES_STUB, searchStubPlaces } from './places-stub';

export interface PlacePrediction {
  place_id: string;
  description: string;
  main_text: string;
  secondary_text: string;
  full_address: string;
}

function toPlacePrediction(prediction: google.maps.places.PlacePrediction): PlacePrediction {
  const text = prediction.text.text;
  return {
    place_id: prediction.placeId,
    description: text,
    main_text: prediction.mainText?.text ?? text,
    secondary_text: prediction.secondaryText?.text ?? '',
    full_address: text,
  };
}

/**
 * Search for place predictions using Google Places Autocomplete
 */
export async function searchPlacesAutocomplete(
  query: string,
  options?: {
    types?: string[];
    location?: google.maps.LatLng | google.maps.LatLngLiteral;
    radius?: number;
    /** Only places inside this box come back, unlike `location`, which only ranks them. */
    restriction?: google.maps.LatLngBoundsLiteral;
    /** Only places in these countries, as ISO 3166-1 alpha-2 codes, at most 15. */
    includedRegionCodes?: string[];
  }
): Promise<PlacePrediction[]> {
  if (!query || query.length < 2) {
    return [];
  }
  if (PLACES_STUB) return searchStubPlaces(query, options?.includedRegionCodes);

  const maps = await loadGooglePlaces();
  const location = options?.location;
  const radius = options?.radius;
  const { suggestions } = await maps.places.AutocompleteSuggestion.fetchAutocompleteSuggestions({
    input: query,
    includedPrimaryTypes: options?.types,
    locationBias:
      !options?.restriction && location && radius ? { center: location, radius } : undefined,
    locationRestriction: options?.restriction,
    includedRegionCodes: options?.includedRegionCodes,
  });

  return suggestions.flatMap(({ placePrediction }) =>
    placePrediction ? [toPlacePrediction(placePrediction)] : []
  );
}
