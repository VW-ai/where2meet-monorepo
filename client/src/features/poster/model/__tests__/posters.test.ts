import { describe, expect, it } from 'vitest';
import { CAT_POSTERS, CHRISTMAS_CAT_POSTERS, catPosterFor, findPoster } from '../posters';

describe('catPosterFor', () => {
  it.each([
    ['Ramen with Leo', 'ramen'],
    ['K-BBQ + karaoke', 'ramen'],
    ['周五一起吃火锅', 'ramen'],
    ['Friday drinks', 'drinks'],
    ['周五喝酒', 'drinks'],
    ['Pickup game', 'hoops'],
    ['Book club', 'book'],
    ['Coffee catch-up', 'coffee'],
    ['café with Ana', 'coffee'],
    ['Picnic in the park', 'picnic'],
    ['Birthday dinner', 'party'],
  ])('%s gets %s', (title, prop) => {
    expect(catPosterFor(title).prop).toBe(prop);
  });

  it.each(['', 'Board games', 'Theater night', 'Great bread tour', 'Team sync', '周末见面'])(
    '%j keeps the party hat',
    (title) => {
      expect(catPosterFor(title).prop).toBe('party');
    }
  );
});

it('finds every cat poster by the ID an event saves', () => {
  for (const poster of CAT_POSTERS) expect(findPoster(poster.id)).toBe(poster);
});

describe('catPosterFor at Christmas', () => {
  it.each([
    ['Secret Santa', 'gift'],
    ['Christmas dinner', 'santa'],
    ['跨年', 'santa'],
    ['Tree lighting', 'tree'],
    ['Friday drinks', 'drinks'],
    ['Board games', 'santa'],
  ])('%s gets %s', (title, prop) => {
    expect(catPosterFor(title, true).prop).toBe(prop);
  });

  it('keeps the everyday cats the rest of the year', () => {
    expect(catPosterFor('Christmas dinner').prop).toBe('ramen');
    expect(catPosterFor('Secret Santa').prop).toBe('party');
  });
});

it('finds every holiday cat, so plans keep theirs after the season', () => {
  for (const poster of CHRISTMAS_CAT_POSTERS) expect(findPoster(poster.id)).toBe(poster);
});
