import type { PlacePrediction } from './places-autocomplete';

const STUB_PLACES: readonly PlacePrediction[] = [
  ['stub_peter_luger_steak_house', 'Peter Luger Steak House', 'Broadway, Brooklyn, NY, USA'],
  ['stub_keens_steakhouse_midtown', 'Keens Steakhouse', 'West 36th Street, New York, NY, USA'],
  ['stub_old_homestead_steakhouse', 'Old Homestead Steakhouse', '9th Avenue, New York, NY, USA'],
  ['stub_ridgewood_chop_house_queens', 'Ridgewood Chop House', 'Myrtle Avenue, Ridgewood, NY, USA'],
  ['stub_joes_pizza_carmine_street', "Joe's Pizza", 'Carmine Street, New York, NY, USA'],
  ['stub_hoboken_chop_house_nj', 'Hoboken Chop House', 'Washington Street, Hoboken, NJ, USA'],
].map(([place_id, main_text, secondary_text]) => ({
  place_id,
  main_text,
  secondary_text,
  description: `${main_text}, ${secondary_text}`,
  full_address: `${main_text}, ${secondary_text}`,
}));

export const PLACES_STUB = process.env.NEXT_PUBLIC_PLACES_STUB === '1';

export function searchStubPlaces(query: string): PlacePrediction[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return STUB_PLACES.filter((place) =>
    words.every((word) => place.description.toLowerCase().includes(word))
  );
}
