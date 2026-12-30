import type { UpdateEventDTO } from '@/entities';
import { fromLocalFields, type LocalFields } from '@/shared/lib/meeting-times';
import { redateTitle } from '@/shared/lib/meetup-title';

export function eventEdits(
  title: string,
  opened: LocalFields,
  edited: LocalFields,
  timeZone: string | undefined,
  openedTimeZone?: string | null
): UpdateEventDTO {
  const rescheduled =
    edited.date !== '' && (edited.date !== opened.date || edited.time !== opened.time);
  if (!rescheduled) return { title };
  const meetingTime = fromLocalFields(edited.date, edited.time);
  return {
    title: opened.date
      ? redateTitle(
          title,
          {
            at: new Date(fromLocalFields(opened.date, opened.time)),
            timeZone: openedTimeZone ?? timeZone,
          },
          { at: new Date(meetingTime), timeZone }
        )
      : title,
    meetingTime,
    meetingTimeZone: timeZone,
  };
}
