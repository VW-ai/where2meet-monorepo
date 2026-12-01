import { describe, expect, it } from 'vitest';
import { mergePlaces } from '../model/community';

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
