// Pinned so the expectations hold on any machine; evening Eastern times fall on the next UTC day.
process.env.TZ = 'America/New_York';

import fc from 'fast-check';
import { fromLocalFields, toLocalFields } from '@/shared/lib/meeting-times';

describe('meeting time form fields', () => {
  it('shows an evening meeting on its local day', () => {
    expect(toLocalFields('2026-10-17T01:30:00.000Z')).toEqual({
      date: '2026-10-16',
      time: '21:30',
    });
  });

  it('saves the fields back to the same instant', () => {
    expect(fromLocalFields('2026-10-16', '21:30')).toBe('2026-10-17T01:30:00.000Z');
  });

  it('keeps an evening meeting where it was when the form is saved unchanged', () => {
    const { date, time } = toLocalFields('2026-10-17T01:30:00.000Z');
    expect(fromLocalFields(date, time)).toBe('2026-10-17T01:30:00.000Z');
  });

  it('reads a date without a time as local midnight', () => {
    expect(fromLocalFields('2026-10-16', '')).toBe('2026-10-16T04:00:00.000Z');
  });
});

/** The wall clock in a zone, to the second, as a UTC timestamp. */
const clocks = new Map<string, Intl.DateTimeFormat>();
function wallClock(at: number, timeZone: string): number {
  if (!clocks.has(timeZone)) {
    clocks.set(
      timeZone,
      new Intl.DateTimeFormat('en-US', {
        timeZone,
        hourCycle: 'h23',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    );
  }
  const parts = Object.fromEntries(
    clocks
      .get(timeZone)!
      .formatToParts(at)
      .map(({ type, value }) => [type, Number(value)])
  );
  return Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
}

const HOUR = 3_600_000;

/** How many instants show this wall-clock minute: 2 when the clocks went back over it. */
function instantsShowing(minute: number, near: number, timeZone: string): number {
  const offsets = new Set(
    [-26, -3, -1, 0, 1, 3, 26].map((h) => {
      const at = Math.floor((near + h * HOUR) / 1000) * 1000;
      return wallClock(at, timeZone) - at;
    })
  );
  const instants = new Set<number>();
  for (const offset of offsets) {
    const at = minute - offset;
    if (Math.floor(wallClock(at, timeZone) / 60_000) * 60_000 === minute) instants.add(at);
  }
  return instants.size;
}

describe('meeting time form fields, any zone', () => {
  const zones = Intl.supportedValuesOf('timeZone');
  const instant = fc.integer({ min: Date.UTC(1990, 0, 1), max: Date.UTC(2060, 0, 1) });

  // Skips the minutes a zone shows twice when clocks go back: one form value can't name both.
  it('#69: the form shows the local date and time, and saving it unchanged keeps the minute', () => {
    const before = process.env.TZ;
    try {
      fc.assert(
        fc.property(instant, fc.constantFrom(...zones), (at, timeZone) => {
          process.env.TZ = timeZone;
          const local = wallClock(at, timeZone);
          const minute = Math.floor(local / 60_000) * 60_000;
          fc.pre(instantsShowing(minute, at, timeZone) === 1);

          const meetingTime = new Date(at).toISOString();
          const fields = toLocalFields(meetingTime);
          const [date, time] = new Date(minute).toISOString().slice(0, 16).split('T');
          expect(fields).toEqual({ date, time });

          const saved = Date.parse(fromLocalFields(fields.date, fields.time));
          expect(at - saved).toBeGreaterThanOrEqual(0);
          expect(at - saved).toBeLessThan(60_000);
        })
      );
    } finally {
      if (before === undefined) delete process.env.TZ;
      else process.env.TZ = before;
    }
  });
});
