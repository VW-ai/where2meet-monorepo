import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { inNycAddress, mergePlaces } from '../model/community';

const OURS = {
  placeId: 'ChIJuw6oHVZZwokRzYyh9VP9irE',
  label: 'Stavros Niarchos Foundation Library',
  note: 'Several floors of seats.',
  tags: ['manhattan'],
};

describe('mergePlaces', () => {
  it('puts visitor places after ours and marks them', () => {
    const merged = mergePlaces(
      [OURS],
      [{ placeId: 'ChIJjW5AuIFZwokRdNPH7jFGigM', label: ' Black Cat LES ', note: 'Big tables' }]
    );
    expect(merged).toEqual([
      { ...OURS, community: false },
      {
        placeId: 'ChIJjW5AuIFZwokRdNPH7jFGigM',
        label: 'Black Cat LES',
        note: 'Big tables',
        tags: [],
        community: true,
      },
    ]);
  });

  it('skips a visitor place we already list, and malformed rows', () => {
    const merged = mergePlaces(
      [OURS],
      [
        { placeId: OURS.placeId, label: 'Library', note: 'dup' },
        { placeId: 'not a place id!', label: 'Bad', note: 'x' },
        { placeId: 'ChIJjW5AuIFZwokRdNPH7jFGigM', label: '', note: 'x' },
        null,
      ]
    );
    expect(merged.map((place) => place.label)).toEqual([OURS.label]);
  });
});

describe('inNycAddress', () => {
  it('keeps New York results and drops New Jersey ones', () => {
    expect(inNycAddress('Brooklyn, NY, USA')).toBe(true);
    expect(inNycAddress('Mercer Street, New York, NY, USA')).toBe(true);
    expect(inNycAddress('New York, NY 10003, USA')).toBe(true);
    expect(inNycAddress('Main Street, Chatham, NJ, USA')).toBe(false);
    expect(inNycAddress('Jersey City, NJ, USA')).toBe(false);
    expect(inNycAddress('Newark, NJ 07102')).toBe(false);
  });
});

const STATES =
  'AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY'.split(
    ' '
  );

describe('inNycAddress properties', () => {
  it('#226: keeps a "City, ST[ ZIP], USA" line iff the state is New York', () => {
    const word = fc
      .string({
        unit: fc.constantFrom(...'abcdefghijklmnopqrstuvwxyz'),
        minLength: 2,
        maxLength: 9,
      })
      .map((w) => w[0].toUpperCase() + w.slice(1));
    // Real place names, so a town is never called just "NY" or "New York" outside New York.
    const place = fc
      .array(word, { minLength: 1, maxLength: 3 })
      .map((words) => words.join(' '))
      .filter((name) => name !== 'Ny' && name !== 'New York');
    const street = fc.option(
      place.map((name) => `${name} Street, `),
      { nil: '' }
    );
    const state = fc.constantFrom(...STATES, 'New York', 'New Jersey');
    const zip = fc.option(
      fc.integer({ min: 0, max: 99999 }).map((n) => ` ${String(n).padStart(5, '0')}`),
      {
        nil: '',
      }
    );
    fc.assert(
      fc.property(street, place, state, zip, (before, city, st, code) => {
        expect(inNycAddress(`${before}${city}, ${st}${code}, USA`)).toBe(
          st === 'NY' || st === 'New York'
        );
      })
    );
  });
});
