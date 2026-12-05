import { inNycAddress, NYC_BOUNDS } from '@/features/nyc-map/model/community';
import type { PlacePrediction } from '@/shared/lib/google-maps/places-autocomplete';
import type { Area } from './dive';

/** Google's autocomplete takes at most 15 region codes. */
const MAX_REGION_CODES = 15;

export interface SearchScope {
  restriction?: google.maps.LatLngBoundsLiteral;
  includedRegionCodes?: string[];
  keep: (prediction: PlacePrediction) => boolean;
}

const keepAll = () => true;

/**
 * How the answer search narrows to a round's area. It only spares the player suggestions the
 * API would reject: a continent, or every country but a few, has no region filter, so its
 * search covers the world and the API judges the area.
 */
export function searchScope(area: Area): SearchScope {
  switch (area.kind) {
    case 'nyc':
      return {
        restriction: NYC_BOUNDS,
        keep: (prediction) => inNycAddress(prediction.secondary_text),
      };
    case 'city':
      return { includedRegionCodes: [area.countryCode], keep: keepAll };
    case 'country':
      return area.codes.length <= MAX_REGION_CODES
        ? { includedRegionCodes: area.codes, keep: keepAll }
        : { keep: keepAll };
    case 'continent':
    case 'excludeCountries':
    case 'world':
      return { keep: keepAll };
  }
}
