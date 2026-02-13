'use client';

import { Moon } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { EmptyState } from './EmptyState';
import { SleepHypnogram } from './charts/SleepHypnogram';
import { HRVChart } from './charts/HRVChart';
import { Spo2Chart } from './charts/Spo2Chart';
import { FrequencyDomainChart } from './charts/FrequencyDomainChart';
import { SLEEP_STAGE_COLORS, SLEEP_STAGE_ORDER, toTimestamp } from '@/lib/chart-utils';
import type { SleepSession, SleepStageEvent, SleepStageSummary, HrvIntradayPoint, Spo2Point } from '@/lib/types';

type SleepSuiteProps = {
  sleepEvents: SleepStageEvent[];
  sleepSummary: SleepStageSummary[];
  sleepSession: SleepSession | null;
  hrvData: HrvIntradayPoint[];
  spo2Data: Spo2Point[];
};

function summarizeStages(
  sleepSummary: SleepStageSummary[],
  sleepEvents: SleepStageEvent[],
) {
  const totals: Record<string, number> = {};

  for (const stage of sleepSummary) {
    totals[stage.stage] = stage.total_minutes;
  }

  if (!sleepSummary.length) {
    for (const event of sleepEvents) {
      totals[event.stage] = (totals[event.stage] ?? 0) + Math.round(event.duration_seconds / 60);
    }
  }

  return totals;
}

function resolveSleepWindow(
  sleepSession: SleepSession | null,
  sleepEvents: SleepStageEvent[],
) {
  const eventTimes = sleepEvents
    .map((event) => {
      const start = toTimestamp(event.time);
      if (start == null) return null;
      return {
        start,
        end: start + event.duration_seconds * 1000,
      };
    })
    .filter((event): event is { start: number; end: number } => event != null);

  if (eventTimes.length) {
    const starts = eventTimes.map((event) => event.start);
    const ends = eventTimes.map((event) => event.end);
    return {
      start: Math.min(...starts),
      end: Math.max(...ends),
    };
  }

  const sessionStart = sleepSession?.time ? toTimestamp(sleepSession.time) : null;
  if (sessionStart == null || !Number.isFinite(sleepSession?.duration)) return null;
  return {
    start: sessionStart,
    end: sessionStart + (sleepSession?.duration ?? 0),
  };
}

export function SleepSuite({
  sleepEvents,
  sleepSummary,
  sleepSession,
  hrvData,
  spo2Data,
}: SleepSuiteProps) {
  const validSleepEvents = sleepEvents.filter((event) => toTimestamp(event.time) != null);
  const stageTotals = summarizeStages(sleepSummary, validSleepEvents);
  const sleepWindow = resolveSleepWindow(sleepSession, validSleepEvents);

  const hasSleepEvents = validSleepEvents.length > 0;
  const hasSleepSummary = sleepSummary.length > 0;
  const hasSleepSession = sleepSession != null;
  const hasSleepData = hasSleepEvents || hasSleepSummary || hasSleepSession;
  const hasHrv = hrvData.length > 0;
  const hasSpo2 = spo2Data.length > 0;

  const allStagesZero = SLEEP_STAGE_ORDER.every((stage) => (stageTotals[stage] ?? 0) === 0);
  const allDataMissing = !hasSleepData && !hasHrv && !hasSpo2;

  if (allDataMissing) {
    return (
      <EmptyState
        title="No Sleep Data Recorded"
        description="Wear your Charge 6 to bed tonight to capture sleep stages, HRV, and oxygen saturation."
        icon={Moon}
        accentColor="--metric-sleep"
      />
    );
  }

  return (
    <div className="grid min-h-0 gap-4">
      <div className="grid min-h-0 grid-cols-1 gap-4 xl:grid-cols-[1.2fr_1fr]">
        <Card className="relative flex h-full min-h-0 flex-col overflow-hidden border-white/15 bg-[linear-gradient(165deg,rgba(129,140,248,0.22)_0%,rgba(51,65,85,0.46)_44%,rgba(2,6,23,0.78)_100%)] shadow-[0_24px_55px_-35px_rgba(99,102,241,0.5)] backdrop-blur-2xl">
          <span
            className="pointer-events-none absolute left-5 right-5 top-0 h-[2px] rounded-full opacity-60"
            style={{ background: 'linear-gradient(90deg, hsl(var(--metric-sleep)) 0%, transparent 50%)' }}
          />
          <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-[radial-gradient(ellipse_at_35%_0%,rgba(255,255,255,0.06),transparent_65%)]" />
          <div className="relative z-10 border-b border-white/[0.05] px-5 py-2.5">
            <div className="flex items-center justify-between gap-4">
              <div className="inline-flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-[hsl(var(--metric-sleep))] shadow-[0_0_6px_hsl(var(--metric-sleep)/0.45)]" />
                <span className="text-[10px] font-medium tracking-[0.02em] text-slate-200/90">
                  Sleep Architecture
                </span>
              </div>
              {!allStagesZero ? (
                <div className="max-w-[70%] overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  <div className="flex min-w-max items-center gap-1 whitespace-nowrap">
                    {SLEEP_STAGE_ORDER.map((stage) => (
                      <div
                        key={stage}
                        className="inline-flex h-[22px] items-center gap-1 rounded-full border border-white/10 bg-white/[0.035] px-1.5 backdrop-blur-[6px]"
                        title={
                          stage === 'deep' ? 'Deep sleep: Essential for physical recovery' :
                          stage === 'rem' ? 'REM sleep: Important for cognitive function' :
                          stage === 'light' ? 'Light sleep: Transition phase between sleep stages' :
                          'Wake: Periods of being awake during sleep time'
                        }
                      >
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: SLEEP_STAGE_COLORS[stage] }}
                        />
                        <span className="text-[7px] font-medium uppercase tracking-[0.05em] text-slate-400/90">
                          {stage}
                        </span>
                        <span className="text-[9px] font-semibold tabular-nums text-slate-200/95">
                          {stageTotals[stage] ?? 0}m
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <span className="text-[10px] font-medium text-slate-300/70">No sleep recorded</span>
              )}
            </div>
          </div>
          <div className="relative z-10 flex-1 min-h-0 px-3 pb-3 pt-2 sm:px-3.5">
            {hasSleepEvents ? (
              <div className="h-[clamp(210px,30vh,290px)] w-full min-w-0 p-0">
                <SleepHypnogram events={validSleepEvents} />
              </div>
            ) : (
              <div className="flex h-[clamp(210px,30vh,290px)] items-center justify-center">
                <p className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-0.5 text-[9px] font-medium uppercase tracking-[0.08em] text-slate-300/80">
                  No sleep stages
                </p>
              </div>
            )}
          </div>
        </Card>

        {hasSpo2 ? (
          <Spo2Chart data={spo2Data} sleepWindow={sleepWindow} />
        ) : (
          <EmptyState
            title="No SpO2 Data"
            description="Overnight oxygen saturation was not recorded for this day."
            icon={Moon}
            accentColor="--metric-sleep"
            compact
          />
        )}
      </div>

      <div className="grid min-h-0 grid-cols-1 gap-4 xl:grid-cols-2">
        {hasHrv ? (
          <HRVChart data={hrvData} sleepEvents={validSleepEvents} />
        ) : (
          <EmptyState
            title="No HRV Data"
            description="HRV intraday measurements were not recorded for this day."
            icon={Moon}
            accentColor="--metric-sleep"
            compact
          />
        )}

        {hasHrv ? (
          <FrequencyDomainChart data={hrvData} sleepEvents={validSleepEvents} />
        ) : (
          <EmptyState
            title="No Frequency Data"
            description="Frequency-domain metrics are unavailable without HRV readings."
            icon={Moon}
            accentColor="--metric-sleep"
            compact
          />
        )}
      </div>
    </div>
  );
}
