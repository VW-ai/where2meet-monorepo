'use client';

import { useState } from 'react';
import { phonePlan } from '@/features/meeting/model/phone-plan-store';
import { defineMessages, useMessages } from '@/shared/lib/i18n';
import { atTime, DateSheet, DEFAULT_TIME } from '@/shared/ui/date-sheet';

const messages = defineMessages({
  en: { title: 'When are you meeting?' },
  zh: { title: '你们什么时候见？' },
});

function nextEvening(): Date {
  const now = new Date();
  const evening = atTime(now, DEFAULT_TIME);
  if (evening <= now) evening.setDate(evening.getDate() + 1);
  return evening;
}

/** Opens on the next evening, so Done always saves the time that is on screen. */
export function PhoneTimeSheet() {
  const t = useMessages(messages);
  const [when, setWhen] = useState(nextEvening);
  return (
    <DateSheet
      open
      onOpenChange={(open) => !open && phonePlan.closeTimeSheet()}
      title={t.title}
      date={when}
      onDateTimeChange={setWhen}
      onLater={() => void phonePlan.finishTimeSheet(null)}
      onDone={() => void phonePlan.finishTimeSheet(when)}
    />
  );
}
