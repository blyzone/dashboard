'use client';

import { Card } from '@/components/ui/card';
import { TinyChart } from '../components/charts/TinyChart';
import { cn } from '@/lib/utils';
import type { TrendPoint } from '@/lib/types';
import { AlertTriangle, Droplets, HeartPulse, LineChart, Activity } from 'lucide-react';
import type { AfiyahBalance } from '@/lib/health-calculations';
import type { MetricStatus } from '@/types/metrics';

interface MetricDisplayProps {
  label: string;
  value: string | number;
  unit: string;
  trend: TrendPoint[];
  status: MetricStatus;
}

const statusStyles = {
  good: { icon: HeartPulse, color: 'text-green-400', bg: 'bg-green-400/10' },
  moderate: { icon: AlertTriangle, color: 'text-yellow-400', bg: 'bg-yellow-400/10' },
  low: { icon: AlertTriangle, color: 'text-red-400', bg: 'bg-red-400/10' },
  muted: { icon: LineChart, color: 'text-foreground/50', bg: 'bg-foreground/10' },
  optimal: { icon: HeartPulse, color: 'text-emerald-400', bg: 'bg-emerald-400/10' },
  fair: { icon: AlertTriangle, color: 'text-amber-400', bg: 'bg-amber-400/10' },
  poor: { icon: AlertTriangle, color: 'text-red-400', bg: 'bg-red-400/10' },
};

function MetricDisplay({ label, value, unit, trend, status }: MetricDisplayProps) {
  const { icon: Icon, color, bg } = statusStyles[status];
  return (
    <div className="flex items-start gap-4">
      <div className={cn('flex h-8 w-8 items-center justify-center rounded-lg', bg)}>
        <Icon className={cn('h-4 w-4', color)} />
      </div>
      <div className="flex-1">
        <div className="flex items-baseline justify-between">
          <p className="text-sm font-medium text-foreground/80">{label}</p>
          <p className="font-mono text-lg font-semibold text-foreground">
            {value} <span className="text-sm font-normal text-foreground/50">{unit}</span>
          </p>
        </div>
        <div className="mt-1 h-10 w-full">
          <TinyChart data={trend} status={status} />
        </div>
      </div>
    </div>
  );
}

interface CardiovascularCardProps {
  avgHr: number | null;
  restingHr: number | null;
  hrv: number | null;
  spo2: number | null;
  readiness?: AfiyahBalance | null;  // Optional readiness data
  hrStatus: MetricStatus;
  hrvStatus: MetricStatus;
  spo2Status: MetricStatus;
  hrTrend: TrendPoint[];
  hrvTrend: TrendPoint[];
  spo2Trend: TrendPoint[];
}

export function CardiovascularCard({
  avgHr,
  restingHr,
  hrv,
  spo2,
  readiness,
  hrStatus,
  hrvStatus,
  spo2Status,
  hrTrend,
  hrvTrend,
  spo2Trend,
}: CardiovascularCardProps) {
  // Determine readiness status color
  const readinessColor = readiness?.status === 'Optimal' 
    ? 'text-green-400' 
    : readiness?.status === 'Good' 
      ? 'text-yellow-400' 
      : 'text-red-400';

  return (
    <Card>
      <div className="p-4 border-b border-white/10">
        <h3 className="font-semibold text-white">Cardiovascular & Readiness</h3>
        <p className="text-sm text-foreground/60">Heart rate, variability, oxygen saturation, and daily readiness.</p>
      </div>
      <div className="p-4 space-y-6">
        {readiness && (
          <div className="flex items-center gap-3 p-3 rounded-lg bg-white/[0.03] border border-white/5">
            <Activity className={`h-5 w-5 ${readinessColor}`} />
            <div>
              <p className="text-sm font-medium text-foreground/80">Daily Readiness</p>
              <p className={`font-semibold text-lg ${readinessColor}`}>
                {Math.round(readiness.score)}/100 - {readiness.status}
              </p>
            </div>
          </div>
        )}
        <MetricDisplay
          label="Avg. Heart Rate"
          value={avgHr ? Math.round(avgHr) : '--'}
          unit="bpm"
          trend={hrTrend}
          status={hrStatus}
        />
        <MetricDisplay
          label="Heart Rate Variability (HRV)"
          value={hrv ? Math.round(hrv) : '--'}
          unit="ms"
          trend={hrvTrend}
          status={hrvStatus}
        />
        <MetricDisplay
          label="Blood Oxygen (SpO2)"
          value={spo2 ? spo2.toFixed(1) : '--'}
          unit="%"
          trend={spo2Trend}
          status={spo2Status}
        />
      </div>
    </Card>
  );
}