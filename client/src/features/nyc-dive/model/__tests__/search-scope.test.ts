import { describe, expect, it } from 'vitest';
import { searchStubPlaces } from '@/shared/lib/google-maps/places-stub';
import { parseDailyDive } from '../dive';
import { areaCopy } from '../area';
import { searchScope } from '../search-scope';

const names = (query: string, regionCodes?: string[]) =>
  searchStubPlaces(query, regionCodes).map((place) => place.main_text);

describe('searchScope', () => {
  it('keeps a round from an API without areas to the NYC box and NY addresses', () => {
    const dive = parseDailyDive({
      number: 1,
      date: '2026-12-04',
      rounds: [{ id: 'r', prompt: 'p', placeNoun: 'steakhouse', conditions: {} }],
    });
    const round = dive?.rounds[0];
    const scope = searchScope(round?.answerKind === 'place' ? round.area : { kind: 'world' });
    expect(scope.restriction).toEqual({ south: 40.49, north: 40.92, west: -74.26, east: -73.7 });
    const kept = (secondary_text: string) =>
      scope.keep({
        place_id: 'p',
        main_text: 'm',
        secondary_text,
        description: '',
        full_address: '',
      });
    expect(kept('72 W 36th St, New York, NY, USA')).toBe(true);
    expect(kept('300 Washington St, Hoboken, NJ, USA')).toBe(false);
  });

  it('searches a country round in that country and a continent round everywhere', () => {
    const japan = searchScope({ kind: 'country', codes: ['JP'] });
    expect(japan).toMatchObject({ includedRegionCodes: ['JP'] });
    expect(japan.restriction).toBeUndefined();
    expect(names('a', japan.includedRegionCodes)).toEqual(['Fushimi Inari Taisha']);

    const asia = searchScope({ kind: 'continent', continents: ['AS'] });
    expect(asia.restriction).toBeUndefined();
    expect(asia.includedRegionCodes).toBeUndefined();
    expect(names('a', asia.includedRegionCodes)).toContain('Eiffel Tower');
  });
});

describe('areaCopy', () => {
  it('words the search for the round’s area, not always for New York', () => {
    expect(areaCopy({ kind: 'nyc' })).toEqual({
      placeholder: 'Search a place in NYC',
      empty: 'No places in New York City match.',
    });
    expect(areaCopy({ kind: 'continent', continents: ['AS'] }).placeholder).toBe(
      'Search a place in Asia'
    );
    expect(areaCopy({ kind: 'excludeCountries', codes: ['JP'] }).empty).toBe(
      'No places outside Japan match.'
    );
    expect(areaCopy({ kind: 'world' })).toEqual({
      placeholder: 'Search anywhere',
      empty: 'No places match.',
    });
  });
});
