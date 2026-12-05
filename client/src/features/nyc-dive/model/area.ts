import type { Area } from './dive';
import { countryName } from './countries';

const CONTINENT_NAMES: Readonly<Record<string, string>> = {
  AF: 'Africa',
  AN: 'Antarctica',
  AS: 'Asia',
  EU: 'Europe',
  NA: 'North America',
  OC: 'Oceania',
  SA: 'South America',
};

const anyOf = new Intl.ListFormat('en', { type: 'disjunction' });
const allOf = new Intl.ListFormat('en', { type: 'conjunction' });

/** Where a round's answer must be, as a phrase such as "in Asia" or "outside Japan". */
function where(area: Area): string | null {
  switch (area.kind) {
    case 'nyc':
      return 'in NYC';
    case 'city':
      return `in ${area.name}`;
    case 'country':
      return `in ${anyOf.format(area.codes.map(countryName))}`;
    case 'continent':
      return `in ${anyOf.format(area.continents.map((code) => CONTINENT_NAMES[code] ?? code))}`;
    case 'excludeCountries':
      return `outside ${allOf.format(area.codes.map(countryName))}`;
    case 'world':
      return null;
  }
}

/** The answer search's placeholder and its no-results line, from the round's area. */
export function areaCopy(area: Area): { placeholder: string; empty: string } {
  const phrase = where(area);
  if (!phrase) return { placeholder: 'Search anywhere', empty: 'No places match.' };
  const empty = area.kind === 'nyc' ? 'in New York City' : phrase;
  return { placeholder: `Search a place ${phrase}`, empty: `No places ${empty} match.` };
}
