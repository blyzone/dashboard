'use client';

import * as React from 'react';
import { DayPicker } from 'react-day-picker';
import { ChevronLeft, ChevronRight } from 'lucide-react';

import { cn } from '@/lib/utils';

export type CalendarProps = React.ComponentProps<typeof DayPicker>;

export function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  components,
  ...props
}: CalendarProps) {
  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      className={cn('p-3', className)}
      classNames={{
        months: 'flex flex-col gap-4',
        month: 'space-y-4',

        month_caption: 'flex items-center justify-between px-2',
        caption_label: 'text-[14px] font-semibold text-foreground tracking-tight',

        nav: 'flex items-center gap-2',
        button_previous:
          'h-8 w-8 rounded-full bg-[hsl(var(--muted))] text-foreground/70 transition hover:bg-[hsl(var(--muted))]/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 disabled:opacity-50 inline-flex items-center justify-center',
        button_next:
          'h-8 w-8 rounded-full bg-[hsl(var(--muted))] text-foreground/70 transition hover:bg-[hsl(var(--muted))]/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 disabled:opacity-50 inline-flex items-center justify-center',

        month_grid: 'w-full border-collapse',
        weekdays: 'flex',
        weekday:
          'w-9 text-xs font-semibold uppercase tracking-[0.16em] text-foreground/45',
        week: 'mt-2 flex w-full',

        day: 'relative h-9 w-9 p-0 text-center',
        day_button:
          'h-9 w-9 rounded-full text-sm text-foreground transition hover:bg-foreground/6 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 disabled:pointer-events-none inline-flex items-center justify-center',

        selected:
          'bg-primary text-primary-foreground ring-1 ring-primary/20 hover:bg-primary/90 rounded-full',
        today: 'bg-foreground/5 text-foreground ring-1 ring-foreground/10 font-semibold rounded-full',
        outside: 'text-foreground/50 opacity-60',
        disabled: 'text-foreground/40 opacity-40',

        range_start:
          'bg-primary text-primary-foreground ring-1 ring-primary/20',
        range_end:
          'bg-primary text-primary-foreground ring-1 ring-primary/20',
        range_middle:
          'rounded-none bg-foreground/5 text-foreground hover:bg-foreground/5',

        ...classNames,
      }}
      components={{
        Chevron: ({ orientation, ...chevronProps }) => {
          const Icon = orientation === 'left' ? ChevronLeft : ChevronRight;
          return (
            <Icon
              className="h-4 w-4"
              aria-hidden="true"
              {...chevronProps}
            />
          );
        },
        ...components,
      }}
      {...props}
    />
  );
}

Calendar.displayName = 'Calendar';
