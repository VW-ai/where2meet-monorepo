import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { coverCredit, creditLine, LICENSES, type License, type Photo } from '../photos';

function photo(author: string, license: Photo['credit']['license']): Photo {
  return {
    src: '/blog/images/a.jpg',
    width: 1280,
    height: 960,
    alt: 'A street',
    caption: 'A street',
    credit: {
      author,
      license,
      pageUrl: 'https://commons.wikimedia.org/wiki/File:A.jpg',
      cropped: false,
    },
  };
}

describe('coverCredit', () => {
  it('says a CC BY photo is cropped, because the cover always crops it', () => {
    expect(coverCredit(photo('Jazz Guy', 'CC BY 2.0'))).toBe('Jazz Guy, CC BY 2.0, cropped');
    expect(coverCredit(photo('Jakub Hałun', 'CC BY 4.0'))).toBe('Jakub Hałun, CC BY 4.0, cropped');
  });

  it('leaves CC0 and public-domain credits as they are', () => {
    expect(coverCredit(photo('Phi', 'CC0'))).toBe('Phi, CC0');
    expect(coverCredit(photo('Ypsilonatshared', 'Public domain'))).toBe(
      'Ypsilonatshared, Public domain'
    );
  });
});

describe('coverCredit properties', () => {
  it('#51: adds "cropped" exactly when the license asks for attribution', () => {
    const licenses = Object.keys(LICENSES) as License[];
    fc.assert(
      fc.property(
        fc.string({ unit: 'grapheme', minLength: 1, maxLength: 30 }),
        fc.constantFrom(...licenses),
        fc.boolean(),
        (author, license, cropped) => {
          const credited = {
            ...photo(author, license),
            credit: { ...photo(author, license).credit, cropped },
          };
          expect(coverCredit(credited)).toBe(
            LICENSES[license].attribution
              ? `${creditLine(credited)}, cropped`
              : creditLine(credited)
          );
        }
      )
    );
  });
});
