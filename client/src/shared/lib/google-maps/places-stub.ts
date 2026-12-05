import type { PlacePrediction } from './places-autocomplete';

type StubPlace = PlacePrediction & { region: string };

const STUB_PLACES: readonly StubPlace[] = [
  ['stub_peter_luger_steak_house', 'Peter Luger Steak House', '178 Broadway, Brooklyn, NY, USA'],
  ['stub_keens_steakhouse_midtown', 'Keens Steakhouse', '72 W 36th St, New York, NY, USA'],
  ['stub_old_homestead_steakhouse', 'Old Homestead Steakhouse', '56 9th Ave, New York, NY, USA'],
  [
    'stub_ridgewood_chop_house_queens',
    'Ridgewood Chop House',
    '60-12 Myrtle Ave, Ridgewood, NY, USA',
  ],
  ['stub_joes_pizza_carmine_street', "Joe's Pizza", '7 Carmine St, New York, NY, USA'],
  ['stub_di_fara_pizza_midwood', 'Di Fara Pizza', '1424 Avenue J, Brooklyn, NY, USA'],
  ['stub_grimaldis_pizzeria_dumbo', "Grimaldi's Pizzeria", '1 Front St, Brooklyn, NY, USA'],
  [
    'stub_denninos_pizzeria_staten_island',
    "Denino's Pizzeria",
    '524 Port Richmond Ave, Staten Island, NY, USA',
  ],
  ['stub_zero_otto_nove_bronx', 'Zero Otto Nove', '2357 Arthur Ave, Bronx, NY, USA'],
  ['stub_joes_shanghai_flushing', "Joe's Shanghai", '136-21 37th Ave, Flushing, NY, USA'],
  ['stub_ippudo_east_village', 'Ippudo NY', '65 4th Ave, New York, NY, USA'],
  ['stub_ess_a_bagel_midtown', 'Ess-a-Bagel', '831 3rd Ave, New York, NY, USA'],
  ['stub_devocion_williamsburg', 'Devoción', '69 Grand St, Brooklyn, NY, USA'],
  [
    'stub_little_canal_coffee_queens',
    'Little Canal Coffee',
    '10-34 47th Rd, Long Island City, NY, USA',
  ],
  ['stub_moma_midtown', 'The Museum of Modern Art', '11 W 53rd St, New York, NY, USA'],
  ['stub_yonkers_chop_house', 'Yonkers Chop House', '1 Larkin Plaza, Yonkers, NY, USA'],
  ['stub_eiffel_tower_paris', 'Eiffel Tower', 'Av. Gustave Eiffel, Paris, France', 'fr'],
  ['stub_fushimi_inari_kyoto', 'Fushimi Inari Taisha', 'Fushimi Ward, Kyoto, Japan', 'jp'],
  [
    'stub_christ_the_redeemer_rio',
    'Christ the Redeemer',
    'Parque Nacional da Tijuca, Rio de Janeiro, Brazil',
    'br',
  ],
  [
    'stub_museo_antropologia_cdmx',
    'Museo Nacional de Antropología',
    'Chapultepec, Ciudad de México, CDMX, Mexico',
    'mx',
  ],
  ['stub_railay_beach_krabi', 'Railay Beach', 'Ao Nang, Krabi, Thailand', 'th'],
  ['stub_louvre_paris', 'Louvre Museum', 'Paris, France', 'fr'],
  [
    'stub_neuschwanstein_castle',
    'Neuschwanstein Castle',
    'Neuschwansteinstraße 20, Schwangau, Germany',
    'de',
  ],
].map(([place_id, main_text, secondary_text, region = 'us']) => ({
  place_id,
  region,
  main_text,
  secondary_text,
  description: `${main_text}, ${secondary_text}`,
  full_address: `${main_text}, ${secondary_text}`,
}));

export const PLACES_STUB = process.env.NEXT_PUBLIC_PLACES_STUB === '1';

export function searchStubPlaces(query: string, regionCodes?: string[]): PlacePrediction[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const regions = regionCodes?.map((code) => code.toLowerCase());
  return STUB_PLACES.filter(
    (place) =>
      (!regions || regions.includes(place.region)) &&
      words.every((word) => place.description.toLowerCase().includes(word))
  ).map(({ region: _region, ...prediction }) => prediction);
}
