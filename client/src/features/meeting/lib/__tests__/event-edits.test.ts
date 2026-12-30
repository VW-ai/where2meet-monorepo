process.env.TZ = 'America/New_York';

import { describe, expect, it } from 'vitest';
import { eventEdits } from '@/features/meeting/lib/event-edits';
import { toLocalFields } from '@/shared/lib/meeting-times';

const STORED_WITH_SECONDS = '2026-10-17T01:30:45.000Z';

describe('eventEdits from the edit form in New York', () => {
  it('sends only the title when a meeting stored with seconds is opened and renamed', () => {
    const opened = toLocalFields(STORED_WITH_SECONDS);
    expect(eventEdits('Renamed dinner', opened, opened, 'America/Los_Angeles')).toEqual({
      title: 'Renamed dinner',
    });
  });

  it("sends the new time with the editor's zone when the time changes", () => {
    const opened = toLocalFields(STORED_WITH_SECONDS);
    expect(
      eventEdits('Friday dinner', opened, { date: '2026-10-16', time: '22:00' }, 'America/New_York')
    ).toEqual({
      title: 'Friday dinner',
      meetingTime: '2026-10-17T02:00:00.000Z',
      meetingTimeZone: 'America/New_York',
    });
  });

  it.each([
    ['Deb’s meetup · Fri, Oct 16', 'Deb’s meetup · Tue, Oct 20'],
    ['小明发起的见面 · 10月16日周五', '小明发起的见面 · 10月20日周二'],
    ['Friday dinner', 'Friday dinner'],
  ])('moves the date %s ends in when the day changes', (title, expected) => {
    const opened = toLocalFields(STORED_WITH_SECONDS);
    const edited = { ...opened, date: '2026-10-20' };
    expect(eventEdits(title, opened, edited, 'America/New_York').title).toBe(expected);
  });

  it('finds the date a meetup was named with in another time zone', () => {
    // 10 PM Friday in Los Angeles is already Saturday in New York.
    const opened = toLocalFields('2027-06-19T05:00:00.000Z');
    const edited = { date: '2027-06-25', time: '19:00' };
    expect(
      eventEdits(
        'Deb’s meetup · Fri, Jun 18',
        opened,
        edited,
        'America/New_York',
        'America/Los_Angeles'
      ).title
    ).toBe('Deb’s meetup · Fri, Jun 25');
  });

  it("saves the new time and keeps the title when the browser doesn't know the stored zone", () => {
    const opened = toLocalFields(STORED_WITH_SECONDS);
    const edited = { date: '2026-10-20', time: '19:00' };
    expect(
      eventEdits('Friday dinner', opened, edited, 'America/New_York', 'Mars/Olympus_Mons')
    ).toEqual({
      title: 'Friday dinner',
      meetingTime: '2026-10-20T23:00:00.000Z',
      meetingTimeZone: 'America/New_York',
    });
  });
});
