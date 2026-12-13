import { describe, expect, it } from 'vitest';
import { findGuides } from '../guide-search';

const guides = [
  { title: 'Places for coffee', area: 'SoHo, New York', terms: 'Grace’s Café', href: '/ny' },
  { title: 'Play a game', area: 'Los Angeles', terms: 'basketball', href: '/la' },
  { title: 'Courts nearby', area: 'San Francisco', terms: 'basketball', href: '/sf' },
  { title: 'Private rooms', area: 'Boston', terms: 'La Sala', href: '/bos' },
];

describe('guide search', () => {
  it.each([
    ['   ', []],
    ['NYC cafe', ['/ny']],
    ['soho   grace’s', ['/ny']],
    ['GRACES coffee', ['/ny']],
    ['LA', ['/la']],
    ['L.A. basketball', ['/la']],
    ['basketball sf', ['/sf']],
    ['La Sala', ['/bos']],
    ['basketball', ['/la', '/sf']],
    ['no match', []],
  ] as const)('matches %s across area, title and place names', (query, paths) => {
    expect(findGuides(guides, query).map((guide) => guide.href)).toEqual(paths);
  });
});
