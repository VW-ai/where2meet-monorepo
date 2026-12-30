'use client';

import { Button } from '@/shared/ui/button';
import { Calendar } from '@/shared/ui/calendar';
import { ScrollArea } from '@/shared/ui/scroll-area';
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/popover';
import { atTime, DateSheet, DEFAULT_TIME, timeSlotClass } from '@/shared/ui/date-sheet';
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
  },
  zh: {
    placeholder: '选择日期和时间',
    dialog: '选择日期和时间',
    chosen: 'M月d日 EEEE HH:mm',
    dayHeading: 'M月d日 EEEE',
    slot: 'HH:mm',
  },
});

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
    setOpen(false);
  };

  const calendar = (
    <Calendar
      mode="single"
      selected={selectedDate}
      onSelect={handleDateSelect}
      className="p-4 sm:p-5"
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
        <DateSheet
          open={open}
          onOpenChange={setOpen}
          title={t.dialog}
          date={date}
          onDateTimeChange={onDateTimeChange}
          onLater={() => {
            onDateTimeChange(undefined);
            setOpen(false);
          }}
          onDone={() => setOpen(false)}
          trigger={trigger}
        />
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
                        className={timeSlotClass(selectedTime === timeSlot)}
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
