'use client';

import { useMemo, useState } from 'react';
import { format } from 'date-fns';
import { useQuery } from '@tanstack/react-query';
import { motion, useReducedMotion } from 'framer-motion';
import { WeeklyTrends } from '../components/WeeklyTrends';
import { PageDateHeader } from '../components/PageDateHeader';
import { useDashboardDate } from '@/components/DashboardDateContext';
import { fetchTrends } from '@/lib/health-data';
import { cn } from '@/lib/utils';

const rangeOptions = [
  { label: '7d', value: 7 },
  { label: '30d', value: 30 },
  { label: '90d', value: 90 },
  { label: '180d', value: 180 },
];

export default function TrendsPage() {
  const { selectedDate } = useDashboardDate();
  const [rangeDays, setRangeDays] = useState(30);
  const shouldReduceMotion = useReducedMotion();
  const dateKey = useMemo(() => format(selectedDate, 'yyyy-MM-dd'), [selectedDate]);

  const heartRateQuery = useQuery({
    queryKey: ['trends', 'heart_rate', dateKey, rangeDays],
    queryFn: () => fetchTrends('heart_rate', dateKey, rangeDays),
  });
  const stepsQuery = useQuery({
    queryKey: ['trends', 'steps', dateKey, rangeDays],
    queryFn: () => fetchTrends('steps', dateKey, rangeDays),
  });
  const hrvQuery = useQuery({
    queryKey: ['trends', 'hrv', dateKey, rangeDays],
    queryFn: () => fetchTrends('hrv', dateKey, rangeDays),
  });
  const spo2Query = useQuery({
    queryKey: ['trends', 'spo2', dateKey, rangeDays],
    queryFn: () => fetchTrends('spo2', dateKey, rangeDays),
  });
  const sleepQuery = useQuery({
    queryKey: ['trends', 'sleep', dateKey, rangeDays],
    queryFn: () => fetchTrends('sleep', dateKey, rangeDays),
  });
  const deepSleepQuery = useQuery({
    queryKey: ['trends', 'deep_sleep', dateKey, rangeDays],
    queryFn: () => fetchTrends('deep_sleep', dateKey, rangeDays),
  });
  const temperatureQuery = useQuery({
    queryKey: ['trends', 'temperature', dateKey, rangeDays],
    queryFn: () => fetchTrends('temperature', dateKey, rangeDays),
  });
  const neuropathyQuery = useQuery({
    queryKey: ['trends', 'neuropathy', dateKey, rangeDays],
    queryFn: () => fetchTrends('neuropathy', dateKey, rangeDays),
  });

  const heartRate = heartRateQuery.data?.data ?? [];
  const steps = stepsQuery.data?.data ?? [];
  const hrv = hrvQuery.data?.data ?? [];
  const spo2 = spo2Query.data?.data ?? [];
  const sleep = sleepQuery.data?.data ?? [];
  const deepSleep = deepSleepQuery.data?.data ?? [];
  const temperature = temperatureQuery.data?.data ?? [];
  const neuropathy = neuropathyQuery.data?.data ?? [];
  const rangeSelector = (
    <div className="relative inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 p-1.5 backdrop-blur-md shadow-[var(--shadow-soft)]">
      {rangeOptions.map((option) => (
        <button
          key={option.value}
          onClick={() => setRangeDays(option.value)}
          className={cn(
            'relative rounded-full px-4 py-1.5 text-xs font-semibold uppercase tracking-wide transition-colors duration-200 ease-out motion-reduce:transition-none',
            rangeDays === option.value
              ? 'text-foreground'
              : 'text-foreground/45 hover:text-foreground/80'
          )}
        >
          {rangeDays === option.value && (
            <motion.span
              layoutId="range-pill"
              className="absolute inset-0.5 rounded-full bg-white/10 ring-1 ring-white/10"
              transition={shouldReduceMotion ? { duration: 0 } : { type: 'spring', stiffness: 360, damping: 26 }}
            />
          )}
          <span className="relative z-10">{option.label}</span>
        </button>
      ))}
    </div>
  );

  return (
    <div className="flex h-[calc(100vh-7rem)] min-h-0 flex-col gap-3 overflow-hidden animate-in fade-in duration-300">
      <PageDateHeader title="Trends" />
      <div className="min-h-0 flex flex-1 flex-col">
        <WeeklyTrends
          heartRate={heartRate}
          steps={steps}
          hrv={hrv}
          spo2={spo2}
          sleep={sleep}
          deepSleep={deepSleep}
          temperature={temperature}
          neuropathy={neuropathy}
          title="Balance Overview"
          subtitle={`Rolling ${rangeDays}-day rhythms across the body's signals.`}
          rangeDays={rangeDays}
          actions={rangeSelector}
          className="flex-1 min-h-0"
        />
      </div>
    </div>
  );
}
