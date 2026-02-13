'use client';

import { useMemo } from 'react';
import { format } from 'date-fns';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle } from 'lucide-react';

import { ChartSkeleton } from '../components/LoadingStates';
import { SleepSuite } from '../components/SleepSuite';
import { PageDateHeader } from '../components/PageDateHeader';
import { fetchHrv, fetchSleep, fetchSpo2 } from '@/lib/health-data';
import { useDashboardDate } from '@/components/DashboardDateContext';

export default function SleepPage() {
  const { selectedDate } = useDashboardDate();
  const dateKey = useMemo(() => format(selectedDate, 'yyyy-MM-dd'), [selectedDate]);

  const sleepQuery = useQuery({ queryKey: ['sleep', dateKey], queryFn: () => fetchSleep(dateKey) });
  const hrvQuery = useQuery({ queryKey: ['hrv', dateKey], queryFn: () => fetchHrv(dateKey) });
  const spo2Query = useQuery({ queryKey: ['spo2', dateKey], queryFn: () => fetchSpo2(dateKey) });

  const sleepSession = sleepQuery.data?.session ?? null;
  const sleepSummary = sleepQuery.data?.stageSummary ?? [];
  const sleepEvents = sleepQuery.data?.stageEvents ?? [];
  const hrvData = hrvQuery.data?.intraday ?? [];
  const spo2Data = spo2Query.data?.data ?? [];
  const isLoading = sleepQuery.isLoading || hrvQuery.isLoading || spo2Query.isLoading;
  const hasError = sleepQuery.isError || hrvQuery.isError || spo2Query.isError;

  const refetchAll = () => {
    void sleepQuery.refetch();
    void hrvQuery.refetch();
    void spo2Query.refetch();
  };

  return (
    <div className="flex h-[calc(100vh-7rem)] min-h-0 flex-col gap-3 overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-300">
      <PageDateHeader title="Sleep" />

      <div className="min-h-0 flex flex-1 flex-col overflow-hidden">
        {isLoading ? (
          <div className="grid h-full min-h-0 grid-rows-[1fr_1fr] gap-6">
            <div className="grid min-h-0 grid-cols-1 gap-6 xl:grid-cols-[1.2fr_1fr]">
              <ChartSkeleton title="Architecture" />
              <ChartSkeleton title="SpO2" />
            </div>
            <div className="grid min-h-0 grid-cols-1 gap-6 xl:grid-cols-2">
              <ChartSkeleton title="Time Domain" />
              <ChartSkeleton title="Frequency Domain" />
            </div>
          </div>
        ) : hasError ? (
          <div className="flex h-full items-center justify-center">
            <div className="max-w-md rounded-2xl border border-rose-500/20 bg-rose-500/10 p-6 text-center">
              <div className="mx-auto mb-4 flex h-10 w-10 items-center justify-center rounded-full border border-rose-500/30">
                <AlertTriangle className="h-5 w-5 text-rose-400" />
              </div>
              <h2 className="text-base font-semibold text-slate-100">Sleep data unavailable</h2>
              <p className="mt-2 text-sm text-slate-400">
                One or more sleep metrics failed to load for this date.
              </p>
              <button
                type="button"
                onClick={refetchAll}
                className="mt-5 rounded-lg border border-white/10 bg-white/10 px-4 py-2 text-sm font-medium text-slate-100 transition-colors hover:bg-white/[0.14]"
              >
                Retry
              </button>
            </div>
          </div>
        ) : (
          <SleepSuite
            sleepEvents={sleepEvents}
            sleepSummary={sleepSummary}
            sleepSession={sleepSession}
            hrvData={hrvData}
            spo2Data={spo2Data}
          />
        )}
      </div>
    </div>
  );
}
