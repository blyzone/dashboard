'use client';

import { useMemo } from 'react';
import { format } from 'date-fns';
import { useQuery } from '@tanstack/react-query';

import { UnifiedNeuropathyView } from './UnifiedNeuropathyView_Relative';
import { PageDateHeader } from '../components/PageDateHeader';
import { fetchNeuropathy } from '@/lib/health-data';
import { useDashboardDate } from '@/components/DashboardDateContext';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

function UnifiedNeuropathySkeleton() {
  return (
    <Card className="grid grid-cols-1 lg:grid-cols-[1fr_400px] h-full min-h-0 flex-col overflow-hidden">
      {/* Heatmap Skeleton */}
      <div className="relative flex flex-col items-center justify-center p-6 border-r border-border min-h-[600px]">
        <div className="absolute top-6 left-6 space-y-2">
          <Skeleton className="h-3 w-32" />
          <Skeleton className="h-3 w-48" />
        </div>
        <Skeleton className="w-full max-w-[500px] h-[500px] rounded-full" />
      </div>
      {/* Summary Skeleton */}
      <div className="relative z-10 flex-1 min-h-0 overflow-y-auto p-6 space-y-6">
        <div className="grid grid-cols-3 gap-4">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
        <div className="space-y-3 pt-6 border-t border-border">
          <Skeleton className="h-4 w-32" />
          <div className="space-y-2.5">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-6 w-full" />
            ))}
          </div>
        </div>
        <div className="space-y-3 pt-6 border-t border-border">
          <Skeleton className="h-4 w-32" />
          <div className="grid grid-cols-1 gap-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        </div>
      </div>
    </Card>
  );
}

export default function NeuropathyPage() {
  const { selectedDate } = useDashboardDate();
  const dateKey = useMemo(() => format(selectedDate, 'yyyy-MM-dd'), [selectedDate]);

  const neuropathyQuery = useQuery({ queryKey: ['neuropathy', dateKey], queryFn: () => fetchNeuropathy(dateKey) });
  const isLoading = neuropathyQuery.isLoading;

  return (
    <div className="flex h-[calc(100vh-7rem)] min-h-0 flex-col gap-3 overflow-hidden animate-in fade-in duration-300">
      <PageDateHeader title="SFN" />
      <div className="min-h-0 flex-1 overflow-hidden">
        {isLoading ? (
          <UnifiedNeuropathySkeleton />
        ) : (
          <UnifiedNeuropathyView
            daily={neuropathyQuery.data?.daily ?? null}
            zones={neuropathyQuery.data?.zones ?? []}
          />
        )}
      </div>
    </div>
  );
}
