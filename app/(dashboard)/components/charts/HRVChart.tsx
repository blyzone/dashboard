'use client';

import {
  Area,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  ReferenceArea,
  CartesianGrid,
} from 'recharts';
import { format } from 'date-fns';
import { Card } from '@/components/ui/card';
import { movingAverage } from '@/lib/health-calculations';
import { mapHrvSeries, SLEEP_STAGE_COLORS, toTimestamp } from '@/lib/chart-utils';
import { ChartTooltip } from './ChartTooltip';
import type { HrvIntradayPoint, SleepStageEvent } from '@/lib/types';

type StageWindow = { start: number; end: number; stage: SleepStageEvent['stage'] };

function buildStageWindows(events: SleepStageEvent[]) {
  return events
    .map((event) => {
      const start = toTimestamp(event.time);
      if (start == null) return null;
      return {
        start,
        end: start + event.duration_seconds * 1000,
        stage: event.stage,
      };
    })
    .filter((window): window is StageWindow => window != null);
}

function stageForTime(windows: StageWindow[], time: number) {
  return windows.find((window) => time >= window.start && time <= window.end)?.stage ?? null;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function mean(values: Array<number | null | undefined>): number | null {
  const valid = values.filter(isFiniteNumber);
  if (!valid.length) return null;
  const total = valid.reduce((sum, value) => sum + value, 0);
  return total / valid.length;
}

type HRVChartProps = {
  data: HrvIntradayPoint[];
  sleepEvents?: SleepStageEvent[];
};

type StatPillProps = {
  label: string;
  value: string;
  color: string;
};

function StatPill({ label, value, color }: StatPillProps) {
  return (
    <div className="inline-flex h-[22px] min-w-[82px] items-center justify-between rounded-full border border-white/10 bg-white/[0.035] px-1.5 backdrop-blur-[6px]">
      <div className="inline-flex min-w-0 items-center gap-1">
        <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: color, boxShadow: `0 0 6px ${color}4D` }} />
        <span className="text-[7px] font-medium uppercase tracking-[0.05em] text-slate-400/90">{label}</span>
      </div>
      <span className="truncate pl-1 text-[9px] font-semibold tabular-nums text-slate-200/95">{value}</span>
    </div>
  );
}

export function HRVChart({ data, sleepEvents = [] }: HRVChartProps) {
  const series = mapHrvSeries(data);
  const rmssdAverageSeries = movingAverage(
    series.map((point) => point.rmssd),
    3,
  );

  const chartData = series.map((point, index) => ({
    ...point,
    rmssdAverage: rmssdAverageSeries[index],
  }));

  const stageWindows = buildStageWindows(sleepEvents);

  // Calculate statistics
  const rmssdAvg = mean(series.map((point) => point.rmssd));
  const coverageAvg = mean(series.map((point) => point.coverage));
  const coverageLabel = coverageAvg != null ? `${Math.round(coverageAvg * 100)}%` : '--';
  const rmssdLabel = rmssdAvg != null ? `${rmssdAvg.toFixed(1)} ms` : '--';
  const cardClassName =
    'relative flex h-full min-h-0 flex-col overflow-hidden border-white/15 bg-[linear-gradient(165deg,rgba(74,222,128,0.2)_0%,rgba(51,65,85,0.46)_44%,rgba(2,6,23,0.78)_100%)] shadow-[0_24px_55px_-35px_rgba(22,163,74,0.5)] backdrop-blur-2xl';
  const statItems = [
    { label: 'RMSSD', value: rmssdLabel, color: '#22c55e' },
    { label: 'Coverage', value: coverageLabel, color: '#4ade80' },
  ];

  return (
    <Card className={cardClassName}>
      <span
        className="pointer-events-none absolute left-5 right-5 top-0 h-[2px] rounded-full opacity-60"
        style={{ background: 'linear-gradient(90deg, hsl(var(--metric-hrv)) 0%, transparent 50%)' }}
      />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-[radial-gradient(ellipse_at_35%_0%,rgba(255,255,255,0.06),transparent_65%)]" />

      <div className="relative z-10 border-b border-white/[0.05] px-5 py-2.5">
        <div className="flex items-center justify-between gap-4">
          <div className="inline-flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-[hsl(var(--metric-hrv))] shadow-[0_0_6px_hsl(var(--metric-hrv)/0.45)]" />
            <span className="text-[10px] font-medium tracking-[0.02em] text-slate-200/90">Time Domain</span>
          </div>
          <div className="max-w-[70%] overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <div className="flex min-w-max items-center justify-end gap-1 whitespace-nowrap">
              {statItems.map((item) => (
                <StatPill key={item.label} label={item.label} value={item.value} color={item.color} />
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="relative z-10 flex-1 min-h-0 px-3 pb-2 pt-1 sm:px-3.5">
        <div className="h-[clamp(225px,33vh,320px)] w-full min-w-0 p-0">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 10, right: 2, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="hrvCoverage" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="hsl(var(--recovery))" stopOpacity={0.25} />
                  <stop offset="100%" stopColor="hsl(var(--recovery))" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="hsl(var(--border))" strokeOpacity={0.08} vertical={false} />
              {stageWindows.map((window) => (
                <ReferenceArea
                  key={`${window.stage}-${window.start}`}
                  x1={window.start}
                  x2={window.end}
                  fill={SLEEP_STAGE_COLORS[window.stage]}
                  fillOpacity={0.06}
                />
              ))}
              <XAxis
                dataKey="rawTime"
                tickFormatter={(value) => format(new Date(value), 'HH:mm')}
                type="number"
                scale="time"
                domain={['dataMin', 'dataMax']}
                stroke="hsl(var(--muted-foreground))"
                fontSize={10}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                stroke="hsl(var(--muted-foreground))"
                fontSize={10}
                tickLine={false}
                axisLine={false}
                width={28}
              />
              <YAxis yAxisId="coverage" orientation="right" hide />
              <Tooltip
                content={({ active, payload, label }) => {
                  if (!active || !payload?.length) return null;
                  const rawTime = typeof label === 'number' ? label : payload[0]?.payload?.rawTime;
                  if (!isFiniteNumber(rawTime)) return null;
                  const rmssdValue = payload.find((entry) => entry.dataKey === 'rmssd')?.value;
                  const stage = stageForTime(stageWindows, rawTime);
                  const stageLabel = stage ? stage[0].toUpperCase() + stage.slice(1) : null;
                  return (
                    <ChartTooltip
                      timeLabel={format(new Date(rawTime), 'HH:mm')}
                      rows={[
                        { label: 'Stage', value: stageLabel ?? '--' },
                        {
                          label: 'RMSSD',
                          value: isFiniteNumber(rmssdValue) ? rmssdValue.toFixed(1) : null,
                          unit: 'ms',
                        },
                      ]}
                    />
                  );
                }}
              />
              <Area
                yAxisId="coverage"
                type="monotone"
                dataKey="coverage"
                name="Coverage"
                stroke="transparent"
                fill="url(#hrvCoverage)"
              />
              <Line
                type="monotone"
                dataKey="rmssd"
                name="RMSSD"
                stroke="hsl(var(--recovery))"
                strokeWidth={1.15}
                animationDuration={1200}
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="rmssdAverage"
                name="RMSSD (avg)"
                stroke="hsl(var(--recovery))"
                strokeWidth={0.8}
                strokeDasharray="4 4"
                animationDuration={1200}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </Card>
  );
}
