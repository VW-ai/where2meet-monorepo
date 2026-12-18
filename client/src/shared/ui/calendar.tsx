'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import * as React from 'react';
import { DayPicker } from 'react-day-picker';

import { cn } from '@/shared/lib/cn';
import { DATE_FNS_LOCALES, useLocale } from '@/shared/lib/i18n';

export type CalendarProps = React.ComponentProps<typeof DayPicker>;

function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  components: userComponents,
  ...props
}: CalendarProps) {
  const locale = useLocale();
  const defaultClassNames = {
    months: 'relative flex flex-col sm:flex-row gap-4',
    month: 'w-full',
    month_caption: 'relative mx-11 mb-2 flex h-10 items-center justify-center z-20',
    caption_label: 'text-[15px] font-semibold text-[#1a161b]',
    nav: 'absolute top-0 flex w-full justify-between z-10',
    button_previous:
      'flex size-10 items-center justify-center rounded-full text-[#6f6972] hover:bg-[#f4f2ee] hover:text-[#1a161b] focus-visible:outline-2 focus-visible:outline-[#1a161b]',
    button_next:
      'flex size-10 items-center justify-center rounded-full text-[#6f6972] hover:bg-[#f4f2ee] hover:text-[#1a161b] focus-visible:outline-2 focus-visible:outline-[#1a161b]',
    weekday: 'size-10 p-0 text-xs font-medium text-[#8a848c]',
    day_button:
      'relative flex size-10 items-center justify-center rounded-full p-0 text-[#1a161b] transition-colors hover:bg-[#f4f2ee] focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1a161b] group-data-[disabled]:pointer-events-none group-data-[disabled]:text-[#cbc6cc] group-data-[selected]:bg-[#1a161b] group-data-[selected]:text-white group-data-[selected]:hover:bg-[#1a161b]',
    day: 'group size-10 px-0 text-[15px]',
    range_start: 'range-start',
    range_end: 'range-end',
    range_middle: 'range-middle',
    // A thin ring, so today stays findable without competing with the chosen day.
    today: '[&:not([data-selected])>*]:shadow-[inset_0_0_0_1.5px_#1a161b]',
    outside: 'invisible',
    hidden: 'invisible',
    week_number: 'size-10 p-0 text-xs font-medium text-[#8a848c]',
  };

  const mergedClassNames: typeof defaultClassNames = Object.keys(defaultClassNames).reduce(
    (acc, key) => ({
      ...acc,
      [key]: classNames?.[key as keyof typeof classNames]
        ? cn(
            defaultClassNames[key as keyof typeof defaultClassNames],
            classNames[key as keyof typeof classNames]
          )
        : defaultClassNames[key as keyof typeof defaultClassNames],
    }),
    {} as typeof defaultClassNames
  );

  const defaultComponents = {
    Chevron: (props: { orientation?: string }) => {
      if (props.orientation === 'left') {
        return <ChevronLeft size={18} strokeWidth={1.75} {...props} aria-hidden="true" />;
      }
      return <ChevronRight size={18} strokeWidth={1.75} {...props} aria-hidden="true" />;
    },
  };

  const mergedComponents = {
    ...defaultComponents,
    ...userComponents,
  };

  return (
    <DayPicker
      locale={DATE_FNS_LOCALES[locale]}
      showOutsideDays={showOutsideDays}
      className={cn('w-fit', className)}
      classNames={mergedClassNames}
      components={mergedComponents}
      {...props}
    />
  );
}
Calendar.displayName = 'Calendar';

export { Calendar };
