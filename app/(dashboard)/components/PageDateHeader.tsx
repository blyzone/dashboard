'use client';

import { addDays, format, isAfter, startOfDay } from 'date-fns';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useDashboardDate } from '@/components/DashboardDateContext';

type PageDateHeaderProps = {
  title: string;
};

export function PageDateHeader({ title }: PageDateHeaderProps) {
  const { selectedDate, setSelectedDate } = useDashboardDate();
  const today = startOfDay(new Date());

  const goToPreviousDay = () => setSelectedDate(addDays(selectedDate, -1));
  const goToNextDay = () => {
    const nextDay = addDays(selectedDate, 1);
    if (isAfter(startOfDay(nextDay), today)) return;
    setSelectedDate(nextDay);
  };

  return (
    <header className="mx-auto w-fit max-w-full shrink-0">
      <Card className="w-fit border-white/[0.1] bg-[linear-gradient(180deg,rgba(15,23,42,0.78),rgba(2,6,23,0.9))] shadow-[0_12px_34px_-24px_rgba(2,6,23,0.9)] backdrop-blur-xl">
        <div className="flex items-center justify-center whitespace-nowrap px-2.5 py-1 text-center">
          <div className="inline-flex items-center rounded-full border border-white/10 bg-white/[0.03] p-0 backdrop-blur-[6px]">
            <button
              type="button"
              aria-label={`Previous ${title.toLowerCase()} day`}
              onClick={goToPreviousDay}
              className="inline-flex h-[18px] w-[18px] items-center justify-center rounded-full text-slate-300/76 transition-colors hover:bg-white/[0.08] hover:text-slate-100"
            >
              <ChevronLeft className="h-2.5 w-2.5" />
            </button>

            <Popover>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  aria-label={`Pick ${title.toLowerCase()} date`}
                  className="inline-flex h-[18px] items-center gap-1 rounded-full px-1 text-[9px] font-normal tracking-[0.01em] text-slate-300/76 transition-colors hover:bg-white/[0.06]"
                >
                  <CalendarIcon className="h-2.5 w-2.5 text-slate-300/78" />
                  <span>{format(selectedDate, 'EEEE, MMMM d, yyyy')}</span>
                </button>
              </PopoverTrigger>
              <PopoverContent
                align="center"
                sideOffset={8}
                className="w-auto rounded-2xl border-white/10 bg-[linear-gradient(180deg,rgba(15,23,42,0.92),rgba(2,6,23,0.96))] p-3 backdrop-blur-xl"
              >
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  onSelect={(date) => date && setSelectedDate(date)}
                  disabled={(date) => isAfter(startOfDay(date), today)}
                  initialFocus
                />
              </PopoverContent>
            </Popover>

            <button
              type="button"
              aria-label={`Next ${title.toLowerCase()} day`}
              onClick={goToNextDay}
              className="inline-flex h-[18px] w-[18px] items-center justify-center rounded-full text-slate-300/76 transition-colors hover:bg-white/[0.08] hover:text-slate-100 disabled:cursor-not-allowed disabled:opacity-35"
              disabled={isAfter(startOfDay(addDays(selectedDate, 1)), today)}
            >
              <ChevronRight className="h-2.5 w-2.5" />
            </button>
          </div>
        </div>
      </Card>
    </header>
  );
}
