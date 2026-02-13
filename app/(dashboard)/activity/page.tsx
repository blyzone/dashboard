'use client';

import { useMemo } from 'react';
import { format } from 'date-fns';
import { useQuery } from '@tanstack/react-query';

import { ChartSkeleton } from '../components/LoadingStates';
import { ActivitySuite } from '../components/ActivitySuite';
import { PageDateHeader } from '../components/PageDateHeader';
import { fetchHeartRate, fetchSteps, fetchSummaryFull, fetchTrends } from '@/lib/health-data';
import { useDashboardDate } from '@/components/DashboardDateContext';
import { computeAdaptiveStepsPlan } from '@/lib/adaptive-steps';

export default function ActivityPage() {
  const { selectedDate } = useDashboardDate();
  const dateKey = useMemo(() => format(selectedDate, 'yyyy-MM-dd'), [selectedDate]);

  const heartRateQuery = useQuery({
    queryKey: ['heart-rate', dateKey],
    queryFn: () => fetchHeartRate(dateKey)
  });
  const stepsQuery = useQuery({
    queryKey: ['steps', dateKey],
    queryFn: () => fetchSteps(dateKey)
  });

  const summaryQuery = useQuery({
    queryKey: ['summaryFull', dateKey],
    queryFn: () => fetchSummaryFull(dateKey),
  });

  const stepsTrendQuery = useQuery({
    queryKey: ['trends', 'steps', dateKey, 60],
    queryFn: () => fetchTrends('steps', dateKey, 60),
  });

  const neuropathyTrendQuery = useQuery({
    queryKey: ['trends', 'neuropathy', dateKey, 60],
    queryFn: () => fetchTrends('neuropathy', dateKey, 60),
  });

  const heartRateData = heartRateQuery.data?.data ?? [];
  const stepsData = stepsQuery.data?.data ?? [];
  const isLoading = heartRateQuery.isLoading || stepsQuery.isLoading;

  const adaptiveStepsPlan = useMemo(() => {
    const summary = summaryQuery.data?.summary ?? null;
    const neuropathyDaily = summaryQuery.data?.neuropathy?.daily ?? null;
    const stepTrend = stepsTrendQuery.data?.data ?? [];
    const neuropathyTrend = neuropathyTrendQuery.data?.data ?? [];

    if (
      !summary
      && !neuropathyDaily
      && (!stepTrend || stepTrend.length === 0)
      && (!neuropathyTrend || neuropathyTrend.length === 0)
    ) {
      return null;
    }

    return computeAdaptiveStepsPlan({
      summary,
      neuropathyDaily,
      stepTrend,
      neuropathyTrend,
      currentTotalSteps: summary?.totalSteps ?? null,
      dateKey,
      now: new Date(),
    });
  }, [summaryQuery.data, stepsTrendQuery.data, neuropathyTrendQuery.data, dateKey]);

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col gap-2 overflow-hidden">
      <PageDateHeader title="Activity" />

      {isLoading ? (
        <div className="grid min-h-0 flex-1 grid-rows-2 gap-3">
          <ChartSkeleton title="Heart Rate" />
          <ChartSkeleton title="Steps" />
        </div>
      ) : (
        <div className="min-h-0 flex-1">
          <ActivitySuite
            heartRateData={heartRateData}
            stepsData={stepsData}
            adaptiveStepsPlan={adaptiveStepsPlan}
          />
        </div>
      )}
    </div>
  );
}
