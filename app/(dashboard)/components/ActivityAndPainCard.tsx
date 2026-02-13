'use client';

import { Card, CardContent } from '@/components/ui/card';
import { TinyChart } from '../components/charts/TinyChart';
import { cn } from '@/lib/utils';
import type { TrendPoint } from '@/lib/types';
import { HEALTH_THRESHOLDS } from '@/lib/constants';
import { Flame, Footprints, TrendingUp } from 'lucide-react';
import type { MetricStatus } from '@/types/metrics';

interface ActivityAndPainCardProps {
  totalSteps: number | null;
  neuropathyPain: number | null;
  painStatus: MetricStatus;
  stepsTrend: TrendPoint[];
  painTrend: TrendPoint[];
  isLoading?: boolean;
}

// Skeleton loader for the card
function ActivityAndPainCardSkeleton() {
  return (
    <Card className="overflow-hidden">
      <div className="p-5 border-b border-border/40 bg-gradient-to-br from-card to-muted/30">
        <div className="h-5 w-40 bg-muted-foreground/20 rounded mb-2 animate-pulse"></div>
        <div className="h-4 w-64 bg-muted-foreground/10 rounded animate-pulse"></div>
      </div>
      <CardContent className="p-5 space-y-6">
        {/* Steps skeleton */}
        <div className="flex items-start gap-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-muted/50 backdrop-blur-sm">
            <div className="h-4 w-4 bg-muted-foreground/20 rounded-full animate-pulse"></div>
          </div>
          <div className="flex-1">
            <div className="flex items-baseline justify-between">
              <div className="h-4 w-20 bg-muted-foreground/20 rounded animate-pulse"></div>
              <div className="h-6 w-16 bg-muted-foreground/20 rounded animate-pulse"></div>
            </div>
            <div className="mt-3 space-y-2">
              <div className="h-2 w-full rounded-full bg-muted/50">
                <div className="h-2 rounded-full bg-gradient-to-r from-[hsl(var(--metric-steps))] to-[hsl(var(--metric-steps)/0.6)] animate-pulse" style={{ width: '60%' }}></div>
              </div>
              <div className="flex justify-between">
                <div className="h-3 w-16 bg-muted-foreground/10 rounded animate-pulse"></div>
                <div className="h-3 w-12 bg-muted-foreground/10 rounded animate-pulse"></div>
              </div>
            </div>
          </div>
        </div>

        {/* Pain skeleton */}
        <div className="flex items-start gap-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-muted/50 backdrop-blur-sm">
            <div className="h-4 w-4 bg-muted-foreground/20 rounded-full animate-pulse"></div>
          </div>
          <div className="flex-1">
            <div className="flex items-baseline justify-between">
              <div className="h-4 w-24 bg-muted-foreground/20 rounded animate-pulse"></div>
              <div className="h-6 w-12 bg-muted-foreground/20 rounded animate-pulse"></div>
            </div>
            <div className="mt-3 h-10 w-full bg-muted/30 rounded animate-pulse"></div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export function ActivityAndPainCard({
  totalSteps,
  neuropathyPain,
  painStatus,
  stepsTrend,
  painTrend,
  isLoading = false,
}: ActivityAndPainCardProps) {
  if (isLoading) {
    return <ActivityAndPainCardSkeleton />;
  }

  const stepsStatus: MetricStatus =
    totalSteps == null
      ? 'muted'
      : totalSteps >= HEALTH_THRESHOLDS.STEPS_ACTIVE_THRESHOLD
        ? 'good'
        : totalSteps < HEALTH_THRESHOLDS.STEPS_MINIMAL_THRESHOLD
          ? 'low'
          : 'moderate';

  // Visual fill: scale between minimal and active thresholds (no explicit "goal").
  const stepsFillPercent =
    totalSteps == null
      ? 0
      : Math.round(
          Math.max(
            0,
            Math.min(
              1,
              (totalSteps - HEALTH_THRESHOLDS.STEPS_MINIMAL_THRESHOLD) /
                (HEALTH_THRESHOLDS.STEPS_ACTIVE_THRESHOLD -
                  HEALTH_THRESHOLDS.STEPS_MINIMAL_THRESHOLD),
            ),
          ) * 100,
        );

  const stepsLabel =
    totalSteps == null ? 'No data' : stepsStatus === 'good' ? 'High' : stepsStatus === 'low' ? 'Low' : 'Moderate';

  // Determine color based on status
  const getPainColor = (status: typeof painStatus) => {
    switch (status) {
      case 'low':
        return 'from-[hsl(var(--metric-pain))] to-[hsl(var(--metric-pain)/0.6)]';
      case 'moderate':
        return 'from-[hsl(var(--metric-hrv))] to-[hsl(var(--metric-hrv)/0.6)]';
      case 'good':
        return 'from-[hsl(var(--metric-hr))] to-[hsl(var(--metric-hr)/0.6)]';
      default:
        return 'from-muted to-muted/70';
    }
  };

  const getStepsColor = (status: typeof stepsStatus) => {
    switch (status) {
      case 'good':
        return 'from-[hsl(var(--metric-steps))] to-[hsl(var(--metric-steps)/0.6)]';
      case 'moderate':
        return 'from-[hsl(var(--metric-hrv))] to-[hsl(var(--metric-hrv)/0.6)]';
      case 'low':
        return 'from-[hsl(var(--metric-pain))] to-[hsl(var(--metric-pain)/0.6)]';
      default:
        return 'from-muted to-muted/70';
    }
  };

  return (
    <Card className="overflow-hidden transition-all duration-300 hover:shadow-[0_10px_30px_-15px_rgba(0,0,0,0.1)]">
      <div className="p-5 border-b border-border/40 bg-gradient-to-br from-card to-muted/30 relative">
        <div className="absolute top-0 left-0 w-full h-0.5 bg-gradient-to-r from-[hsl(var(--primary))] to-[hsl(var(--metric-steps))] opacity-60"></div>
        <h3 className="font-semibold text-foreground tracking-tight">Activity & Pain</h3>
        <p className="text-sm text-foreground/60 mt-1">Daily movement and reported sensation.</p>
      </div>
      <CardContent className="p-5 space-y-6">
        {/* Steps */}
        <div className="flex items-start gap-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[hsl(var(--metric-steps)/0.1)] to-[hsl(var(--metric-steps)/0.05)] backdrop-blur-sm border border-[hsl(var(--metric-steps)/0.15)]">
            <Footprints className="h-5 w-5 text-[hsl(var(--metric-steps))]" />
          </div>
          <div className="flex-1">
            <div className="flex items-baseline justify-between">
              <p className="text-sm font-medium text-foreground/80">Total Steps</p>
              <p className="font-mono text-lg font-semibold text-foreground">
                {totalSteps != null ? totalSteps.toLocaleString() : '--'}
              </p>
            </div>
            <div className="mt-3 space-y-2">
              <div className="h-2 w-full rounded-full bg-muted/50 overflow-hidden">
                <div
                  className={cn(
                    "h-2 rounded-full transition-all duration-700 ease-out",
                    `bg-gradient-to-r ${getStepsColor(stepsStatus)}`
                  )}
                  style={{ width: `${stepsFillPercent}%` }}
                />
              </div>
              <div className="flex justify-end text-xs text-foreground/60">
                <span className="flex items-center gap-1">
                  <TrendingUp className="w-3 h-3" />
                  {stepsLabel}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Pain */}
        <div className="flex items-start gap-4">
          <div className={cn(
            "flex h-10 w-10 items-center justify-center rounded-xl backdrop-blur-sm border",
            painStatus === 'low' 
              ? 'bg-gradient-to-br from-[hsl(var(--metric-pain)/0.1)] to-[hsl(var(--metric-pain)/0.05)] border-[hsl(var(--metric-pain)/0.15)]' 
              : 'bg-gradient-to-br from-muted/50 to-muted/30 border-border/50'
          )}>
            <Flame className={cn(
              'h-5 w-5',
              painStatus === 'low' 
                ? 'text-[hsl(var(--metric-pain))]' 
                : 'text-foreground/50'
            )} />
          </div>
          <div className="flex-1">
            <div className="flex items-baseline justify-between">
              <p className="text-sm font-medium text-foreground/80">Neuropathy Pain</p>
              <p className="font-mono text-lg font-semibold text-foreground">
                {neuropathyPain ? Math.round(neuropathyPain) : '--'}
                <span className="text-sm font-normal text-foreground/50">/10</span>
              </p>
            </div>
            <div className="mt-3 h-10 w-full">
              <TinyChart data={painTrend} status={painStatus} />
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
