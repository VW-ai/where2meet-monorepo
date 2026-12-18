import { expect, it } from 'vitest';
import { isChristmas } from '../season';

it('runs from December 1 to the end of January 1 in New York, every year', () => {
  expect(isChristmas(new Date('2026-12-01T04:59:00Z'))).toBe(false);
  expect(isChristmas(new Date('2026-12-01T05:00:00Z'))).toBe(true);
  expect(isChristmas(new Date('2027-01-02T04:59:00Z'))).toBe(true);
  expect(isChristmas(new Date('2027-01-02T05:00:00Z'))).toBe(false);
  expect(isChristmas(new Date('2027-11-12T17:00:00Z'))).toBe(false);
});
