'use client';

import { Button } from '@/shared/ui/button';
import { Calendar } from '@/shared/ui/calendar';
import { ScrollArea } from '@/shared/ui/scroll-area';
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/popover';
import * as Dialog from '@radix-ui/react-dialog';
import { Calendar as CalendarIcon } from 'lucide-react';
import { format } from 'date-fns';
import { useState, useEffect, useCallback, useSyncExternalStore } from 'react';
import { cn } from '@/shared/lib/cn';
import { MEETING_TIMES } from '@/shared/lib/meeting-times';
import { DATE_FNS_LOCALES, defineMessages, useLocale } from '@/shared/lib/i18n';

const messages = defineMessages({
  en: {
    placeholder: 'Pick a date and time',
    dialog: 'Choose a date and time',
    chosen: "EEE, MMM d '·' p",
    dayHeading: 'EEEE, d',
    slot: 'p',
    time: 'Time',
    later: 'Decide later',
    done: 'Done',
  },
  zh: {
    placeholder: '选择日期和时间',
    dialog: '选择日期和时间',
    chosen: 'M月d日 EEEE HH:mm',
    dayHeading: 'M月d日 EEEE',
    slot: 'HH:mm',
    time: '时间',
    later: '以后再定',
    done: '完成',
  },
});

const DEFAULT_TIME = '19:00';

// Phones get a bottom sheet instead of a popover, which had no room above the field.
const PHONE = '(max-width: 639px)';
const subscribePhone = (onChange: () => void) => {
  const query = window.matchMedia(PHONE);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
};
const usePhone = () =>
  useSyncExternalStore(
    subscribePhone,
    () => window.matchMedia(PHONE).matches,
    () => false
  );

function atTime(day: Date, time: string): Date {
  const [hours, minutes] = time.split(':').map(Number);
  const combined = new Date(day);
  combined.setHours(hours, minutes, 0, 0);
  return combined;
}

interface AppointmentPickerProps {
  date: Date | undefined;
  onDateTimeChange: (date: Date | undefined) => void;
  label?: string;
  placeholder?: string;
  className?: string;
}

export function AppointmentPicker({
  date,
  onDateTimeChange,
  label,
  placeholder,
  className,
}: AppointmentPickerProps) {
  const locale = useLocale();
  const t = messages[locale];
  const dateLocale = DATE_FNS_LOCALES[locale];
  const today = new Date();
  const phone = usePhone();
  const [open, setOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date>(date || today);
  const [selectedTime, setSelectedTime] = useState<string | null>(
    date ? format(date, 'HH:mm') : null
  );

  // Sync with prop changes
  useEffect(() => {
    if (date) {
      setSelectedDate(date);
      setSelectedTime(format(date, 'HH:mm'));
    }
  }, [date]);

  // The list runs 6:00 to 23:30, so an evening time sits below the fold when the picker reopens.
  const revealSelected = useCallback((slot: HTMLButtonElement | null) => {
    // Scroll only the list, not the page around it.
    const list = slot?.closest<HTMLElement>('[data-radix-scroll-area-viewport]');
    if (!slot || !list) return;
    const offset = slot.getBoundingClientRect().top - list.getBoundingClientRect().top;
    list.scrollTop += offset - (list.clientHeight - slot.offsetHeight) / 2;
  }, []);

  // The sheet's times run sideways, so centre the chosen one in that row the same way.
  const revealSlotSideways = useCallback((slot: HTMLButtonElement | null) => {
    const row = slot?.parentElement;
    if (!slot || !row) return;
    const offset = slot.getBoundingClientRect().left - row.getBoundingClientRect().left;
    row.scrollLeft += offset - (row.clientWidth - slot.offsetWidth) / 2;
  }, []);

  // A day counts as soon as it is picked, at the time already chosen or 7 PM, so the field fills
  // in right away. People tapped a day again and again when nothing seemed to happen.
  const handleDateSelect = (newDate: Date | undefined) => {
    if (!newDate) return;
    const time = selectedTime ?? DEFAULT_TIME;
    setSelectedDate(newDate);
    setSelectedTime(time);
    onDateTimeChange(atTime(newDate, time));
  };

  const handleTimeSelect = (time: string) => {
    setSelectedTime(time);
    onDateTimeChange(atTime(selectedDate, time));
    if (!phone) setOpen(false);
  };

  const decideLater = () => {
    setSelectedDate(new Date());
    setSelectedTime(null);
    onDateTimeChange(undefined);
    setOpen(false);
  };

  const slotClass = (timeSlot: string) =>
    cn(
      'h-10 rounded-full text-[15px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1a161b]',
      selectedTime === timeSlot
        ? 'bg-[#1a161b] text-white'
        : 'bg-[#f4f2ee] text-[#1a161b] hover:bg-[#ebe8e3]'
    );

  const calendar = (
    <Calendar
      mode="single"
      selected={selectedDate}
      onSelect={handleDateSelect}
      className={phone ? 'w-full [&_table]:w-full' : 'p-4 sm:p-5'}
      classNames={
        phone ? { month_caption: 'mx-11 mb-1', day: 'w-auto', weekday: 'w-auto' } : undefined
      }
      disabled={[{ before: today }]}
    />
  );

  const trigger = (
    <Button
      variant="outline"
      className={cn(
        'w-full justify-start text-left font-normal px-4 py-3.5 h-auto rounded-2xl border-2 border-gray-200 hover:bg-transparent hover:border-gray-300',
        !date && 'text-gray-500',
        'focus:outline-none focus:border-coral-500 focus:ring-4 focus:ring-coral-100'
      )}
    >
      <CalendarIcon className="mr-2 h-5 w-5 text-coral-500" />
      {date ? (
        format(date, t.chosen, { locale: dateLocale })
      ) : (
        <span>{placeholder ?? t.placeholder}</span>
      )}
    </Button>
  );

  if (phone) {
    return (
      <div className={cn('w-full', className)}>
        {label && <label className="block text-sm font-semibold text-gray-700 mb-2">{label}</label>}
        <Dialog.Root open={open} onOpenChange={setOpen}>
          <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay className="date-sheet-shade fixed inset-0 z-50 bg-[rgb(10_12_20/0.45)]" />
            <Dialog.Content
              aria-describedby={undefined}
              className="date-sheet fixed inset-x-0 bottom-0 z-50 rounded-t-[28px] bg-white px-5 pt-2.5 pb-[max(20px,env(safe-area-inset-bottom))] text-[#1a161b] shadow-[0_-10px_40px_rgb(0_0_0/0.2)] focus:outline-none"
            >
              <div className="mx-auto mb-3 h-[5px] w-10 rounded-full bg-[#dcd8d3]" aria-hidden />
              <div className="mb-1 flex items-center justify-between">
                <Dialog.Title className="text-[17px] font-semibold">{t.dialog}</Dialog.Title>
                <button
                  type="button"
                  className="rounded-full px-1 text-[15px] text-[#6f6972] focus-visible:outline-2 focus-visible:outline-[#1a161b]"
                  onClick={decideLater}
                >
                  {t.later}
                </button>
              </div>
              {calendar}
              <p className="mt-3 mb-2 text-[13px] text-[#6f6972]">{t.time}</p>
              <div className="date-sheet-times -mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none]">
                {MEETING_TIMES.map((timeSlot) => (
                  <button
                    key={timeSlot}
                    type="button"
                    className={cn(slotClass(timeSlot), 'flex-none px-4')}
                    aria-pressed={selectedTime === timeSlot}
                    ref={selectedTime === timeSlot ? revealSlotSideways : undefined}
                    onClick={() => handleTimeSelect(timeSlot)}
                  >
                    {format(atTime(selectedDate, timeSlot), t.slot, { locale: dateLocale })}
                  </button>
                ))}
              </div>
              <Dialog.Close className="mt-5 h-[54px] w-full rounded-full bg-[#1a161b] text-[17px] font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1a161b]">
                {t.done}
              </Dialog.Close>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      </div>
    );
  }

  return (
    <div className={cn('w-full', className)}>
      {label && <label className="block text-sm font-semibold text-gray-700 mb-2">{label}</label>}
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>{trigger}</PopoverTrigger>
        <PopoverContent
          className="w-auto overflow-hidden rounded-[28px] border-0 bg-white p-0 shadow-[0_2px_6px_rgb(40_34_24/0.08),0_24px_60px_rgb(40_34_24/0.22)]"
          align="start"
          sideOffset={10}
          aria-label={t.dialog}
        >
          <div className="flex max-sm:flex-col">
            {calendar}
            <div className="relative w-full max-sm:h-60 sm:w-52">
              <div className="absolute inset-0 pt-5 sm:pt-6">
                <ScrollArea className="h-full">
                  <p className="px-5 pb-3 text-[15px] font-semibold text-[#1a161b] sm:ps-1">
                    {format(selectedDate, t.dayHeading, { locale: dateLocale })}
                  </p>
                  <div className="grid gap-2 px-5 pb-5 max-sm:grid-cols-3 sm:ps-1">
                    {MEETING_TIMES.map((timeSlot) => (
                      <button
                        key={timeSlot}
                        type="button"
                        className={slotClass(timeSlot)}
                        aria-pressed={selectedTime === timeSlot}
                        ref={selectedTime === timeSlot ? revealSelected : undefined}
                        onClick={() => handleTimeSelect(timeSlot)}
                      >
                        {format(atTime(selectedDate, timeSlot), t.slot, { locale: dateLocale })}
                      </button>
                    ))}
                  </div>
                </ScrollArea>
              </div>
            </div>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
