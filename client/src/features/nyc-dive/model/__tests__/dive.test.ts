import { describe, expect, it } from 'vitest';
import { parseRoundResult, shareText, type Dive } from '../dive';

const dive: Dive = {
  kind: 'daily',
  number: 4,
  date: '2026-12-03',
  rounds: [],
};

describe('shareText', () => {
  it('tells a 0-block answer apart from a miss', () => {
    const zero = parseRoundResult({
      roundId: 'a',
      validTotal: 9,
      answer: { status: 'valid', placeId: 'p1', name: 'MoMA', picks: 9, depth: 0 },
    });
    const miss = parseRoundResult({
      roundId: 'b',
      validTotal: 9,
      answer: { status: 'miss', reason: 'borough', placeId: 'p2', name: "Joe's", reviewCount: 10 },
    });
    if (!zero || !miss) throw new Error('fixtures did not parse');

    expect(shareText(dive, [zero, miss])).toBe(
      'Off the Map #4 · 0 blocks\n🟨⬜\nwhere2meet.org/off-the-map'
    );
  });
});
