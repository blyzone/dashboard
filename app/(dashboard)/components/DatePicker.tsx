'use client';

import * as React from 'react';
import { addDays, format, startOfDay } from 'date-fns';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';

type QuickOffset = {
  label: string;
  offset: number;
};

const DEFAULT_QUICK_OFFSETS: readonly QuickOffset[] = [
  { label: 'Today', offset: 0 },
  { label: 'Yesterday', offset: -1 },
  { label: '7 days ago', offset: -7 },
  { label: '30 days ago', offset: -30 },
];

type DatePickerProps = {
  selectedDate: Date;
  onDateChange: (date: Date) => void;

  isLoading?: boolean;

  /** Optional constraints */
  minDate?: Date;
  maxDate?: Date;

  /** Optional preset shortcuts */
  quickOffsets?: readonly QuickOffset[];
};

/**
 * Clamp a date within optional bounds.
 */
function clampDate(date: Date, min?: Date, max?: Date): Date {
  const t = date.getTime();
  if (min && t < min.getTime()) return min;
  if (max && t > max.getTime()) return max;
  return date;
}

export function DatePicker({
  selectedDate,
  onDateChange = () => {},
  isLoading = false,
  minDate,
  maxDate,
  quickOffsets = DEFAULT_QUICK_OFFSETS,
}: DatePickerProps) {
  const disabled = isLoading;

  const commitDate = React.useCallback(
    (date: Date) => {
      onDateChange(clampDate(date, minDate, maxDate));
    },
    [onDateChange, minDate, maxDate],
  );

  const goToPreviousDay = React.useCallback(
    () => commitDate(addDays(selectedDate, -1)),
    [commitDate, selectedDate],
  );

  const goToNextDay = React.useCallback(
    () => commitDate(addDays(selectedDate, 1)),
    [commitDate, selectedDate],
  );

  const applyQuickOffset = React.useCallback(
    (offset: number) => {
      const base = startOfDay(new Date());
      commitDate(addDays(base, offset));
    },
    [commitDate],
  );

  return (
    <div className="flex h-9 items-center gap-2.5 rounded-full border border-[hsl(var(--border))] bg-[hsl(var(--card))] px-3">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={goToPreviousDay}
        disabled={disabled}
        aria-label="Previous day"
        className="h-8 w-8 rounded-full text-foreground/60 hover:text-foreground hover:bg-[hsl(var(--muted))] transition-colors disabled:opacity-30"
      >
        <ChevronLeft className="h-4 w-4" />
      </Button>

      <Popover>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            disabled={disabled}
            aria-label="Select date"
            className={cn(
              'h-8 px-3 flex items-center gap-2 rounded-full hover:bg-[hsl(var(--muted))] transition-colors group',
              'disabled:opacity-50',
            )}
          >
            <CalendarIcon className="h-4 w-4 text-foreground/70" />
            <span className="hidden sm:inline text-sm font-semibold text-foreground leading-none tracking-tight">
              {format(selectedDate, 'EEEE, MMMM d, yyyy')}
            </span>
            <span className="sm:hidden text-sm font-semibold text-foreground leading-none tracking-tight">
              {format(selectedDate, 'EEE, MMM d')}
            </span>
          </Button>
        </PopoverTrigger>

        <PopoverContent
          align="center"
          sideOffset={8}
          className="w-auto p-4 rounded-[16px] border border-[hsl(var(--border))] bg-[hsl(var(--popover))]"
        >
          <div className="space-y-4">
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={(date) => date && commitDate(date)}
              disabled={(date) => {
                const t = date.getTime();
                if (minDate && t < minDate.getTime()) return true;
                if (maxDate && t > maxDate.getTime()) return true;
                return false;
              }}
              className="p-0"
              initialFocus
            />

            <div className="grid grid-cols-2 gap-2 pt-3 border-t border-[hsl(var(--border))]">
              {quickOffsets.map(({ label, offset }) => (
                <Button
                  key={label}
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => applyQuickOffset(offset)}
                  disabled={disabled}
                  className="rounded-full bg-[hsl(var(--muted))] text-xs font-medium text-foreground/70 hover:text-foreground transition-colors"
                >
                  {label}
                </Button>
              ))}
            </div>
          </div>
        </PopoverContent>
      </Popover>

      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={goToNextDay}
        disabled={disabled}
        aria-label="Next day"
        className="h-8 w-8 rounded-full text-foreground/60 hover:text-foreground hover:bg-[hsl(var(--muted))] transition-colors disabled:opacity-30"
      >
        <ChevronRight className="h-4 w-4" />
      </Button>
    </div>
  );
}
