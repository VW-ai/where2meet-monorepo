'use client';

import { useCallback, type ReactNode } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { format } from 'date-fns';
import { Calendar } from '@/shared/ui/calendar';
import { cn } from '@/shared/lib/cn';
import { MEETING_TIMES } from '@/shared/lib/meeting-times';
import { DATE_FNS_LOCALES, defineMessages, useLocale } from '@/shared/lib/i18n';

const messages = defineMessages({
  en: { slot: 'p', time: 'Time', later: 'Decide later', done: 'Done' },
  zh: { slot: 'HH:mm', time: '时间', later: '以后再定', done: '完成' },
});

export const DEFAULT_TIME = '19:00';

export function atTime(day: Date, time: string): Date {
  const [hours, minutes] = time.split(':').map(Number);
  const combined = new Date(day);
  combined.setHours(hours, minutes, 0, 0);
  return combined;
}

export const timeSlotClass = (selected: boolean) =>
  cn(
    'h-10 rounded-full text-[15px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1a161b]',
    selected ? 'bg-[#1a161b] text-white' : 'bg-[#f4f2ee] text-[#1a161b] hover:bg-[#ebe8e3]'
  );

interface DateSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  date: Date | undefined;
  onDateTimeChange: (date: Date) => void;
  onLater: () => void;
  onDone: () => void;
  trigger?: ReactNode;
}

/** The phone's date and time picker: a sheet across the bottom of the screen. */
export function DateSheet({
  open,
  onOpenChange,
  title,
  date,
  onDateTimeChange,
  onLater,
  onDone,
  trigger,
}: DateSheetProps) {
  const locale = useLocale();
  const t = messages[locale];
  const today = new Date();
  const day = date ?? today;
  const time = date ? format(date, 'HH:mm') : null;

  // The times run sideways, so an evening time starts out of view. Scroll only their row.
  const revealSlot = useCallback((slot: HTMLButtonElement | null) => {
    const row = slot?.parentElement;
    if (!slot || !row) return;
    const offset = slot.getBoundingClientRect().left - row.getBoundingClientRect().left;
    row.scrollLeft += offset - (row.clientWidth - slot.offsetWidth) / 2;
  }, []);

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      {trigger && <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>}
      <Dialog.Portal>
        <Dialog.Overlay className="date-sheet-shade fixed inset-0 z-50 bg-[rgb(10_12_20/0.45)]" />
        <Dialog.Content
          aria-describedby={undefined}
          className="date-sheet fixed inset-x-0 bottom-0 z-50 rounded-t-[28px] bg-white px-5 pt-2.5 pb-[max(20px,env(safe-area-inset-bottom))] text-[#1a161b] shadow-[0_-10px_40px_rgb(0_0_0/0.2)] focus:outline-none"
        >
          <div className="mx-auto mb-3 h-[5px] w-10 rounded-full bg-[#dcd8d3]" aria-hidden />
          <div className="mb-1 flex items-center justify-between">
            <Dialog.Title className="text-[17px] font-semibold">{title}</Dialog.Title>
            <button
              type="button"
              className="rounded-full px-1 text-[15px] text-[#6f6972] focus-visible:outline-2 focus-visible:outline-[#1a161b]"
              onClick={onLater}
            >
              {t.later}
            </button>
          </div>
          <Calendar
            mode="single"
            selected={day}
            defaultMonth={day}
            onSelect={(picked) => picked && onDateTimeChange(atTime(picked, time ?? DEFAULT_TIME))}
            className="w-full [&_table]:w-full"
            classNames={{ month_caption: 'mx-11 mb-1', day: 'w-auto', weekday: 'w-auto' }}
            disabled={[{ before: today }]}
          />
          <p className="mt-3 mb-2 text-[13px] text-[#6f6972]">{t.time}</p>
          <div className="date-sheet-times -mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none]">
            {MEETING_TIMES.map((slot) => (
              <button
                key={slot}
                type="button"
                className={cn(timeSlotClass(time === slot), 'flex-none px-4')}
                aria-pressed={time === slot}
                ref={time === slot ? revealSlot : undefined}
                onClick={() => onDateTimeChange(atTime(day, slot))}
              >
                {format(atTime(day, slot), t.slot, { locale: DATE_FNS_LOCALES[locale] })}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="mt-5 h-[54px] w-full rounded-full bg-[#1a161b] text-[17px] font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1a161b]"
            onClick={onDone}
          >
            {t.done}
          </button>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
