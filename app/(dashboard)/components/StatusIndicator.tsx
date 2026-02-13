'use client';

import { cn } from '@/lib/utils';

import type { MetricStatus } from '@/types/metrics';
type Status = MetricStatus;

const statusColors: Record<Exclude<MetricStatus, 'muted'>, string> = {
  good: 'bg-emerald-500',
  moderate: 'bg-amber-500',
  low: 'bg-red-500',
  optimal: 'bg-emerald-500',
  fair: 'bg-amber-500',
  poor: 'bg-red-500',
};

export function StatusIndicator({
  status,
  size = 'sm',
  className,
}: {
  status: Status;
  size?: 'sm' | 'md' | 'lg';
  animated?: boolean;
  className?: string;
}) {
  if (status === 'muted') return null;

  const sizeClass = size === 'sm' ? 'h-1.5 w-1.5' : size === 'md' ? 'h-2 w-2' : 'h-2.5 w-2.5';

  return (
    <span className={cn('inline-flex rounded-full', sizeClass, statusColors[status as Exclude<MetricStatus, 'muted'>], className)} />
  );
}
