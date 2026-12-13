import { useState } from 'react';
import { addDays, differenceInCalendarDays, format } from 'date-fns';
import { Calendar, ChevronDown, ChevronLeft, ChevronRight, Clock, Check } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/popover';
import { defineMessages, useLocale, useMessages, LANGUAGE_TAGS } from '@/shared/lib/i18n';
import {
  TIME_SLOTS,
  atTime,
  isSameDay,
  onDay,
  pickerDays,
  relativeDay,
  upcoming,
  whenText,
} from '@/features/meeting/lib/phone-plan';
import styles from './planner.module.css';

const messages = defineMessages({
  en: {
    day: 'Choose a day',
    time: 'Choose a time',
    prev: 'Previous two weeks',
    next: 'Next two weeks',
    set: 'Set time',
    custom: 'Other time',
    invalid: 'Choose a later time or change the day.',
  },
  zh: {
    day: '选择日期',
    time: '选择时间',
    prev: '前两周',
    next: '后两周',
    set: '确定时间',
    custom: '其他时间',
    invalid: '请选择更晚的时间或更改日期。',
  },
});

type PickerProps = { when: Date; onPick: (date: Date) => void };

function Days({ when, onPick }: PickerProps) {
  const t = useMessages(messages);
  const locale = useLocale();
  const now = new Date();
  const [page, setPage] = useState(() =>
    Math.max(0, Math.floor(differenceInCalendarDays(when, now) / 14))
  );
  const days = pickerDays(addDays(now, page * 14));
  const range = new Intl.DateTimeFormat(LANGUAGE_TAGS[locale], {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  return (
    <>
      <div className={styles.pager}>
        <button
          type="button"
          aria-label={t.prev}
          disabled={!page}
          onClick={() => setPage(page - 1)}
        >
          <ChevronLeft size={18} />
        </button>
        <span aria-live="polite">{range.formatRange(days[0], days[13])}</span>
        <button type="button" aria-label={t.next} onClick={() => setPage(page + 1)}>
          <ChevronRight size={18} />
        </button>
      </div>
      <div className={styles.days}>
        {days.map((day) => {
          const value = upcoming(onDay(when, day), now);
          return (
            <button
              type="button"
              key={day.getTime()}
              aria-label={range.format(day)}
              aria-pressed={isSameDay(day, when)}
              disabled={!isSameDay(value, day)}
              onClick={() => onPick(value)}
            >
              <small>{whenText.weekday(day, locale)}</small>
              {whenText.dayNumber(day, locale)}
            </button>
          );
        })}
      </div>
    </>
  );
}

function Times({ when, onPick }: PickerProps) {
  const t = useMessages(messages);
  const locale = useLocale();
  const [time, setTime] = useState(format(when, 'HH:mm'));
  const now = new Date();
  const [hour, minute] = time.split(':').map(Number);
  const selected = atTime(when, hour, minute);
  const valid = selected > now && selected.getHours() === hour && selected.getMinutes() === minute;

  return (
    <>
      <div className={styles.presets}>
        {TIME_SLOTS.map(([h, m]) => {
          const slot = atTime(when, h, m);
          return (
            <button
              key={h}
              type="button"
              aria-pressed={hour === h && minute === m}
              disabled={slot <= now}
              onClick={() => onPick(slot)}
            >
              {whenText.time(slot, locale)}
            </button>
          );
        })}
      </div>
      <div className={styles.setTime}>
        <input
          aria-invalid={!valid}
          type="time"
          value={time}
          aria-label={t.custom}
          onChange={(e) => setTime(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && valid) onPick(selected);
          }}
        />
        <button type="button" disabled={!valid} onClick={() => onPick(selected)}>
          {t.set}
          <Check size={16} />
        </button>
      </div>
      {!valid && (
        <p className="mt-2 text-[13px] text-[#9d2731]" role="alert">
          {t.invalid}
        </p>
      )}
    </>
  );
}

export function PlanTime({
  when,
  onChange,
  disabled,
}: {
  when: Date | null;
  onChange: (date: Date) => void;
  disabled: boolean;
}) {
  const [open, setOpen] = useState<'day' | 'time' | null>(null);
  const locale = useLocale();
  const t = useMessages(messages);
  const dayLabel =
    when &&
    (relativeDay(when, new Date(), locale) ??
      when.toLocaleDateString(LANGUAGE_TAGS[locale], { month: 'short', day: 'numeric' }));
  const timeLabel = when && whenText.time(when, locale);
  const choose = (date: Date) => {
    onChange(date);
    setOpen(null);
  };
  return (
    <div className={styles.when}>
      {(['day', 'time'] as const).map((kind) => {
        const day = kind === 'day';
        const Icon = day ? Calendar : Clock;
        const label = day ? dayLabel : timeLabel;
        const Panel = day ? Days : Times;
        return (
          <Popover
            key={kind}
            open={open === kind}
            onOpenChange={(shown) => setOpen(shown ? kind : null)}
          >
            <PopoverTrigger asChild>
              <button
                type="button"
                aria-label={[t[kind], label].filter(Boolean).join(', ')}
                disabled={!when || disabled}
              >
                <Icon aria-hidden="true" />
                <span>{label ?? '…'}</span>
                <ChevronDown aria-hidden="true" />
              </button>
            </PopoverTrigger>
            <PopoverContent
              aria-label={t[kind]}
              className={styles.popover}
              side="top"
              sideOffset={14}
              align={day ? 'start' : 'center'}
              collisionPadding={10}
            >
              {when && <Panel when={when} onPick={choose} />}
            </PopoverContent>
          </Popover>
        );
      })}
    </div>
  );
}
