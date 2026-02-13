'use client';

import { Card } from '@/components/ui/card';
import { TinyChart } from '../components/charts/TinyChart';
import { cn } from '@/lib/utils';
import type { TrendPoint } from '@/lib/types';
import { Bed, Thermometer } from 'lucide-react';
import type { MetricStatus } from '@/types/metrics';

interface SleepAndBodyCardProps {
  sleepScore: number | null;
  sleepStatus: MetricStatus;
  sleepTrend: TrendPoint[];
  sleepStageItems: { label: string; value: string }[];
  temperature: number | null;
}

export function SleepAndBodyCard({
  sleepScore,
  sleepStatus,
  sleepTrend,
  sleepStageItems,
  temperature,
}: SleepAndBodyCardProps) {
  const tempStatus =
    temperature == null ? 'muted' : Math.abs(temperature) > 0.5 ? 'moderate' : 'good';

  return (
    <Card>
      <div className="p-4 border-b border-white/10">
        <h3 className="font-semibold text-white">Sleep & Body</h3>
        <p className="text-sm text-foreground/60">Sleep quality and physiological stress.</p>
      </div>
      <div className="p-4 space-y-6">
        {/* Sleep Score */}
        <div className="flex items-start gap-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-400/10">
            <Bed className="h-4 w-4 text-blue-400" />
          </div>
          <div className="flex-1">
            <div className="flex items-baseline justify-between">
              <p className="text-sm font-medium text-foreground/80">Sleep Score</p>
              <p className="font-mono text-lg font-semibold text-foreground">
                {sleepScore ? Math.round(sleepScore) : '--'}
                <span className="text-sm font-normal text-foreground/50">/100</span>
              </p>
            </div>
            <div className="mt-1 h-10 w-full">
              <TinyChart data={sleepTrend} status={sleepStatus} />
            </div>
          </div>
        </div>

        {/* Sleep Stages */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-2">
          {sleepStageItems.slice(0, 4).map((item) => (
            <div key={item.label}>
              <p className="text-xs uppercase font-medium text-foreground/50">{item.label}</p>
              <p className="font-mono text-sm font-semibold text-foreground/80">{item.value}</p>
            </div>
          ))}
        </div>

        {/* Temperature */}
        <div className="flex items-center justify-between rounded-lg border border-white/10 bg-white/[0.04] p-3">
          <div className="flex items-center gap-3">
            <Thermometer
              className={cn(
                'h-5 w-5',
                tempStatus === 'good' && 'text-sky-400',
                tempStatus === 'moderate' && 'text-amber-400',
                tempStatus === 'muted' && 'text-foreground/50'
              )}
            />
            <p className="text-sm font-medium text-foreground/80">Body Temperature</p>
          </div>
          <p className="font-mono text-sm font-semibold text-foreground">
            {temperature != null ? `${temperature > 0 ? '+' : ''}${temperature.toFixed(2)}°C` : '--'}
            <span className="ml-1 text-xs text-foreground/50">vs baseline</span>
          </p>
        </div>
      </div>
    </Card>
  );
}