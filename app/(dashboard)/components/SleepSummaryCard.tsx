'use client';

import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { Moon, Clock, Bed } from 'lucide-react';
import { format } from 'date-fns';
import { normalizeSleepDurationToMs } from '@/lib/health-calculations';
import type { SleepSession, SleepStageSummary } from '@/lib/types';

type SleepSummaryCardProps = {
  sleepSession: SleepSession | null;
  sleepSummary: SleepStageSummary[];
  className?: string;
};

export function SleepSummaryCard({ 
  sleepSession, 
  sleepSummary,
  className 
}: SleepSummaryCardProps) {
  const sleepStart = sleepSession?.time ? new Date(sleepSession.time) : null;
  const sleepEnd = sleepStart && sleepSession && Number.isFinite(sleepSession.duration)
    ? new Date(sleepStart.getTime() + normalizeSleepDurationToMs(sleepSession.duration))
    : null;
  const timeInBedMinutes = sleepSession?.timeInBed ?? null;
  const timeInBedLabel = timeInBedMinutes
    ? `${Math.floor(timeInBedMinutes / 60)}h ${timeInBedMinutes % 60}m`
    : '--';
  
  const deepSleepMinutes = sleepSummary.find(stage => stage.stage === 'deep')?.total_minutes ?? 0;
  const lightSleepMinutes = sleepSummary.find(stage => stage.stage === 'light')?.total_minutes ?? 0;
  const remSleepMinutes = sleepSummary.find(stage => stage.stage === 'rem')?.total_minutes ?? 0;
  const wakeMinutes = sleepSummary.find(stage => stage.stage === 'wake')?.total_minutes ?? 0;
  
  const hasData = sleepSession !== null || sleepSummary.length > 0;

  return (
    <Card className={cn('relative flex h-full flex-col overflow-hidden', className)}>
      {hasData && (
        <span
          className="pointer-events-none absolute left-5 right-5 top-0 h-[2px] rounded-full opacity-60"
          style={{ background: 'linear-gradient(90deg, hsl(var(--metric-sleep)) 0%, transparent 50%)' }}
        />
      )}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-[radial-gradient(ellipse_at_30%_0%,rgba(255,255,255,0.06),transparent_65%)]" />

      <div className="card-header horizontal">
        <div>
          <p className="section-title-sm">Sleep Summary</p>
          <p className="section-subtitle mt-1">Timing and stage breakdown</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <div className={cn('h-1.5 w-1.5 rounded-full', hasData ? 'bg-[hsl(var(--metric-sleep))]' : 'bg-foreground/20')} />
            <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-foreground/50">
              {hasData ? 'Tracked' : 'No data'}
            </span>
          </div>
        </div>
      </div>

      <div className="relative z-10 flex-1 min-h-0 overflow-y-auto">
        <div className="flex flex-col gap-4 px-5 py-5">
          <div className="space-y-3">
            <p className="section-kicker">Timing</p>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--muted))] p-4">
                <div className="flex items-center gap-2 mb-1">
                  <Clock className="h-3.5 w-3.5 text-foreground/60" />
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-foreground/45">
                    Bedtime
                  </p>
                </div>
                <p className="text-lg font-bold tracking-[-0.02em] text-foreground metric-value">
                  {sleepStart ? format(sleepStart, 'HH:mm') : '--:--'}
                </p>
                <p className="text-[11px] font-medium text-foreground/50 mt-1">Sleep start</p>
              </div>
              
              <div className="rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--muted))] p-4">
                <div className="flex items-center gap-2 mb-1">
                  <Clock className="h-3.5 w-3.5 text-foreground/60" />
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-foreground/45">
                    Wake Time
                  </p>
                </div>
                <p className="text-lg font-bold tracking-[-0.02em] text-foreground metric-value">
                  {sleepEnd ? format(sleepEnd, 'HH:mm') : '--:--'}
                </p>
                <p className="text-[11px] font-medium text-foreground/50 mt-1">Sleep end</p>
              </div>
              
              <div className="rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--muted))] p-4">
                <div className="flex items-center gap-2 mb-1">
                  <Bed className="h-3.5 w-3.5 text-foreground/60" />
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-foreground/45">
                    Time in Bed
                  </p>
                </div>
                <p className="text-lg font-bold tracking-[-0.02em] text-foreground metric-value">
                  {timeInBedLabel}
                </p>
                <p className="text-[11px] font-medium text-foreground/50 mt-1">Total duration</p>
              </div>
              
              <div className="rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--muted))] p-4">
                <div className="flex items-center gap-2 mb-1">
                  <Moon className="h-3.5 w-3.5 text-foreground/60" />
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-foreground/45">
                    Sleep Efficiency
                  </p>
                </div>
                <p className="text-lg font-bold tracking-[-0.02em] text-foreground metric-value">
                  {sleepSession?.efficiency_percent ? `${Math.round(sleepSession.efficiency_percent)}%` : '--%'}
                </p>
                <p className="text-[11px] font-medium text-foreground/50 mt-1">Quality measure</p>
              </div>
            </div>
          </div>

          {sleepSummary.length > 0 && (
            <div className="space-y-3 pt-4 border-t border-[hsl(var(--border))]">
              <p className="section-kicker">Stage Breakdown</p>
              <div className="space-y-2.5">
                {sleepSummary.map((stage) => (
                  <div key={stage.stage} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div 
                        className="h-2.5 w-2.5 rounded-full" 
                        style={{ 
                          backgroundColor: stage.stage === 'deep' ? 'hsl(var(--metric-sleep))' : 
                                          stage.stage === 'rem' ? '#7B6CFF' : 
                                          stage.stage === 'light' ? '#A99BFF' : 
                                          '#FF8C6B' 
                        }}
                      />
                      <span className="text-[12px] font-medium text-foreground capitalize">
                        {stage.stage}
                      </span>
                    </div>
                    <span className="text-[12px] font-semibold text-foreground tabular-nums">
                      {Math.round(stage.total_minutes / 60)}h {stage.total_minutes % 60}m
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {!hasData && (
        <div className="relative z-10 mt-auto border-t border-[hsl(var(--border))] px-5 py-4">
          <div className="flex items-center gap-3 rounded-lg border border-dashed border-[hsl(var(--border))] bg-[hsl(var(--muted))] p-4">
            <div className="h-2 w-2 rounded-full bg-foreground/15" />
            <div>
              <p className="text-[12px] font-semibold text-foreground/60">No sleep data recorded</p>
              <p className="text-[10px] font-medium text-foreground/40 mt-0.5">
                Wear your device tonight to observe sleep quality, duration, and stages.
              </p>
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}
