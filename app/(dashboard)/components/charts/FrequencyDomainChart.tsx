'use client';

import {
  Bar,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  ReferenceArea,
  CartesianGrid,
} from 'recharts';
import { format } from 'date-fns';
import { Card } from '@/components/ui/card';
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

type StatPillProps = {
  label: string;
  value: string;
  color: string;
};

function StatPill({ label, value, color }: StatPillProps) {
  return (
    <div className="inline-flex h-6 w-[92px] items-center justify-between rounded-full border border-white/10 bg-white/[0.035] px-2 backdrop-blur-[6px]">
      <div className="inline-flex min-w-0 items-center gap-1">
        <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: color, boxShadow: `0 0 6px ${color}4D` }} />
        <span className="text-[8px] font-medium uppercase tracking-[0.06em] text-slate-400/90">{label}</span>
      </div>
      <span className="truncate pl-1 text-[10px] font-semibold tabular-nums text-slate-200/95">{value}</span>
    </div>
  );
}

export function FrequencyDomainChart({
  data,
  sleepEvents = [],
}: {
  data: HrvIntradayPoint[];
  sleepEvents?: SleepStageEvent[];
}) {
  const series = mapHrvSeries(data).map((point) => ({
    ...point,
    ratio:
      isFiniteNumber(point.hf_power) && point.hf_power > 0 && isFiniteNumber(point.lf_power)
        ? point.lf_power / point.hf_power
        : null,
  }));

  // Calculate statistics
  const hfPowerAvgValue = mean(series.map((point) => point.hf_power));
  const lfPowerAvgValue = mean(series.map((point) => point.lf_power));
  const ratioAvgValue = mean(series.map((point) => point.ratio));
  const stageWindows = buildStageWindows(sleepEvents);
  const cardClassName =
    'relative flex h-full min-h-0 flex-col overflow-hidden border-white/15 bg-[linear-gradient(165deg,rgba(45,212,191,0.2)_0%,rgba(51,65,85,0.46)_44%,rgba(2,6,23,0.78)_100%)] shadow-[0_24px_55px_-35px_rgba(20,184,166,0.5)] backdrop-blur-2xl';
  const statItems = [
    { label: 'HF', value: hfPowerAvgValue != null ? hfPowerAvgValue.toFixed(2) : '--', color: '#14b8a6' },
    { label: 'LF', value: lfPowerAvgValue != null ? lfPowerAvgValue.toFixed(2) : '--', color: '#2dd4bf' },
    { label: 'Ratio', value: ratioAvgValue != null ? ratioAvgValue.toFixed(2) : '--', color: '#5eead4' },
  ];

  return (
    <Card className={cardClassName}>
      <span
        className="pointer-events-none absolute left-5 right-5 top-0 h-[2px] rounded-full opacity-60"
        style={{ background: 'linear-gradient(90deg, hsl(var(--recovery)) 0%, transparent 50%)' }}
      />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-[radial-gradient(ellipse_at_35%_0%,rgba(255,255,255,0.06),transparent_65%)]" />

      <div className="relative z-10 border-b border-white/[0.05] px-5 py-2.5">
        <div className="flex items-center justify-between gap-4">
          <div className="inline-flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-[hsl(var(--recovery))] shadow-[0_0_6px_hsl(var(--recovery)/0.45)]" />
            <span className="text-[10px] font-medium tracking-[0.02em] text-slate-200/90">Frequency Domain</span>
          </div>
          <div className="max-w-[56%] overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <div className="flex min-w-max items-center justify-end gap-2 whitespace-nowrap">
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
            <ComposedChart data={series} margin={{ top: 10, right: 2, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="hfPower" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="hsl(var(--recovery))" stopOpacity={0.45} />
                  <stop offset="100%" stopColor="hsl(var(--recovery))" stopOpacity={0.1} />
                </linearGradient>
                <linearGradient id="lfPower" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="hsl(var(--recovery))" stopOpacity={0.28} />
                  <stop offset="100%" stopColor="hsl(var(--recovery))" stopOpacity={0.05} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="hsl(var(--border))" strokeOpacity={0.08} vertical={false} />
              {stageWindows.map((window) => (
                <ReferenceArea
                  key={`${window.stage}-${window.start}`}
                  x1={window.start}
                  x2={window.end}
                  fill={SLEEP_STAGE_COLORS[window.stage]}
                  fillOpacity={0.12}
                  ifOverflow="extendDomain"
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
                yAxisId="power"
                stroke="hsl(var(--muted-foreground))"
                fontSize={10}
                tickLine={false}
                axisLine={false}
                width={28}
              />
              <YAxis
                yAxisId="ratio"
                orientation="right"
                stroke="hsl(var(--recovery))"
                fontSize={10}
                tickLine={false}
                axisLine={false}
                tick={false}
                width={10}
              />
              <Tooltip
                content={({ active, payload, label }) => {
                  if (!active || !payload?.length) return null;
                  const rawTime = typeof label === 'number' ? label : payload[0]?.payload?.rawTime;
                  if (!isFiniteNumber(rawTime)) return null;
                  const hfValue = payload.find((entry) => entry.dataKey === 'hf_power')?.value;
                  const lfValue = payload.find((entry) => entry.dataKey === 'lf_power')?.value;
                  const ratioValue = payload.find((entry) => entry.dataKey === 'ratio')?.value;
                  const stage = stageForTime(stageWindows, rawTime);
                  const stageLabel = stage ? stage[0].toUpperCase() + stage.slice(1) : null;
                  return (
                    <ChartTooltip
                      timeLabel={format(new Date(rawTime), 'HH:mm')}
                      rows={[
                        { label: 'Stage', value: stageLabel ?? '--' },
                        {
                          label: 'HF Power',
                          value: isFiniteNumber(hfValue) ? hfValue.toFixed(2) : null,
                        },
                        {
                          label: 'LF Power',
                          value: isFiniteNumber(lfValue) ? lfValue.toFixed(2) : null,
                        },
                        {
                          label: 'LF/HF Ratio',
                          value: isFiniteNumber(ratioValue) ? ratioValue.toFixed(2) : null,
                        },
                      ]}
                    />
                  );
                }}
              />
              <Bar yAxisId="power" dataKey="hf_power" name="HF Power" fill="url(#hfPower)" radius={[6, 6, 0, 0]} />
              <Bar yAxisId="power" dataKey="lf_power" name="LF Power" fill="url(#lfPower)" radius={[6, 6, 0, 0]} />
              <Line yAxisId="ratio" type="monotone" dataKey="ratio" name="LF/HF Ratio" stroke="hsl(var(--recovery))" strokeWidth={1.1} strokeDasharray="4 4" dot={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>
    </Card>
  );
}
