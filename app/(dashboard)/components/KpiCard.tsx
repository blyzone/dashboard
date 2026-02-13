'use client';

import { Card } from '@/components/ui/card';
import type { MetricStatus } from '@/types/metrics';

interface KpiCardProps {
  title: string;
  value: string;
  unit: string;
  status: MetricStatus;
  description: string;
  accentColor?: string;
}

const statusDotColor: Record<MetricStatus, string> = {
  good: '#32D74B',
  optimal: '#32D74B',
  moderate: '#FFD60A',
  fair: '#FFD60A',
  low: '#FF453A',
  poor: '#FF453A',
  muted: '#475569',
};

export function KpiCard({ title, value, unit, status, description, accentColor = '#64748B' }: KpiCardProps) {
  return (
    <Card className="relative flex flex-col overflow-hidden px-4 py-3.5">
      {/* Accent line */}
      <span
        className="pointer-events-none absolute left-4 right-4 top-0 h-[2px] rounded-full opacity-60"
        style={{ background: `linear-gradient(90deg, ${accentColor} 0%, transparent 50%)` }}
      />

      {/* Content */}
      <div className="relative z-10">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">{title}</p>
        <div className="mt-1.5 flex items-baseline gap-1">
          <span className="text-xl font-semibold tabular-nums text-slate-100">{value}</span>
          {unit && <span className="text-xs text-slate-500">{unit}</span>}
        </div>
        <div className="mt-1.5 flex items-center gap-1.5">
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{ backgroundColor: statusDotColor[status] }}
          />
          <span className="text-[10px] text-slate-500">{description}</span>
        </div>
      </div>
    </Card>
  );
}
