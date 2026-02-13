'use client';

import {
  Area,
  AreaChart,
  Line,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';
import { format, startOfDay, startOfHour } from 'date-fns';
import { Card } from '@/components/ui/card';
import { movingAverage } from '@/lib/health-calculations';
import { mapSpo2Series } from '@/lib/chart-utils';
import { ChartTooltip } from './ChartTooltip';
import type { Spo2Point } from '@/lib/types';

type SleepWindow = {
  start: number;
  end: number;
};

type Spo2ChartProps = {
  data: Spo2Point[];
  sleepWindow?: SleepWindow | null;
};

type StatPillProps = {
  label: string;
  value: string;
  color: string;
};

function StatPill({ label, value, color }: StatPillProps) {
  return (
    <div className="inline-flex h-[22px] min-w-[74px] items-center justify-between rounded-full border border-white/10 bg-white/[0.035] px-1.5 backdrop-blur-[6px]">
      <div className="inline-flex min-w-0 items-center gap-1">
        <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: color, boxShadow: `0 0 6px ${color}4D` }} />
        <span className="text-[7px] font-medium uppercase tracking-[0.05em] text-slate-400/90">{label}</span>
      </div>
      <span className="truncate pl-1 text-[9px] font-semibold tabular-nums text-slate-200/95">{value}</span>
    </div>
  );
}

export function Spo2Chart({ data, sleepWindow }: Spo2ChartProps) {
  const chartData = mapSpo2Series(data);
  const values = chartData.map((point) => point.value);
  const minValue = values.length ? Math.min(...values) : null;
  const maxValue = values.length ? Math.max(...values) : null;
  const avgValue = values.length
    ? Math.round((values.reduce((sum, value) => sum + value, 0) / values.length) * 10) / 10
    : null;
  const intervalMs =
    chartData.length > 1 ? Math.abs(chartData[1].rawTime - chartData[0].rawTime) : 60 * 1000;
  const windowSize = Math.max(1, Math.round((15 * 60 * 1000) / intervalMs));
  const smoothedValues = movingAverage(values, windowSize);
  const detailedData = chartData.map((point, index) => ({
    ...point,
    smooth: smoothedValues[index],
  }));

  const dayStart = chartData.length
    ? startOfDay(new Date(chartData[0].rawTime)).getTime()
    : null;
  const dayEnd = dayStart != null ? dayStart + 24 * 60 * 60 * 1000 - 1 : null;
  const sleepPaddingMs = 15 * 60 * 1000;
  const sleepStart = sleepWindow ? sleepWindow.start - sleepPaddingMs : null;
  const sleepEnd = sleepWindow ? sleepWindow.end + sleepPaddingMs : null;
  const domainStart =
    sleepStart != null && dayStart != null ? Math.max(dayStart, sleepStart) : sleepStart ?? dayStart;
  const domainEnd =
    sleepEnd != null && dayEnd != null ? Math.min(dayEnd, sleepEnd) : sleepEnd ?? dayEnd;
  const ticks =
    domainStart != null && domainEnd != null
      ? (() => {
          const startTick = startOfHour(new Date(domainStart)).getTime();
          const results: number[] = [];
          for (let tick = startTick; tick <= domainEnd; tick += 60 * 60 * 1000) {
            results.push(tick);
          }
          return results.length ? results : [domainStart, domainEnd];
        })()
      : chartData
          .filter((point) => Number(format(new Date(point.rawTime), 'mm')) === 0)
          .map((point) => point.rawTime);
  const yDomain = [
    minValue != null ? Math.max(85, Math.floor(minValue - 2)) : 88,
    maxValue != null ? Math.min(100, Math.ceil(maxValue + 1)) : 100,
  ];
  const cardClassName =
    'relative flex h-full min-h-0 flex-col overflow-hidden border-white/15 bg-[linear-gradient(165deg,rgba(34,211,238,0.22)_0%,rgba(51,65,85,0.46)_44%,rgba(2,6,23,0.78)_100%)] shadow-[0_24px_55px_-35px_rgba(8,145,178,0.52)] backdrop-blur-2xl';
  const statItems = [
    { label: 'Avg', value: avgValue != null ? `${avgValue.toFixed(1)}%` : '--', color: '#22d3ee' },
    { label: 'Low', value: minValue != null ? `${minValue.toFixed(1)}%` : '--', color: '#67e8f9' },
    { label: 'High', value: maxValue != null ? `${maxValue.toFixed(1)}%` : '--', color: '#06b6d4' },
  ];

  return (
    <Card className={cardClassName}>
      <span
        className="pointer-events-none absolute left-5 right-5 top-0 h-[2px] rounded-full opacity-60"
        style={{ background: 'linear-gradient(90deg, hsl(var(--metric-spo2)) 0%, transparent 50%)' }}
      />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-[radial-gradient(ellipse_at_35%_0%,rgba(255,255,255,0.06),transparent_65%)]" />

      <div className="relative z-10 border-b border-white/[0.05] px-5 py-2.5">
        <div className="flex items-center justify-between gap-4">
          <div className="inline-flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-[hsl(var(--metric-spo2))] shadow-[0_0_6px_hsl(var(--metric-spo2)/0.45)]" />
            <span className="text-[10px] font-medium tracking-[0.02em] text-slate-200/90">SpO2</span>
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
            <AreaChart data={detailedData} margin={{ top: 8, right: 2, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="spo2Fill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="hsl(var(--oxygen))" stopOpacity={0.25} />
                  <stop offset="100%" stopColor="hsl(var(--oxygen))" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="hsl(var(--border))" strokeOpacity={0.08} vertical={false} />
              {sleepWindow ? (
                <ReferenceArea
                  x1={sleepWindow.start}
                  x2={sleepWindow.end}
                  fill="hsl(var(--sleep))"
                  fillOpacity={0.06}
                />
              ) : null}
              <XAxis
                dataKey="rawTime"
                tickFormatter={(value) => format(new Date(value), 'HH:mm')}
                ticks={ticks}
                type="number"
                scale="time"
                domain={domainStart != null && domainEnd != null ? [domainStart, domainEnd] : undefined}
                stroke="hsl(var(--muted-foreground))"
                fontSize={10}
                tickLine={false}
                axisLine={false}
                minTickGap={24}
              />
              <YAxis
                domain={yDomain}
                stroke="hsl(var(--muted-foreground))"
                fontSize={10}
                tickLine={false}
                axisLine={false}
                width={26}
              />
              <Tooltip
                cursor={{ stroke: 'hsl(var(--border))', strokeDasharray: '4 4' }}
                content={({ active, payload, label }) => {
                if (!active || !payload?.length) return null;
                  const value = payload.find((entry) => entry.dataKey === 'value')?.value;
                  const rawTime = typeof label === 'number' ? label : payload[0]?.payload?.rawTime;
                  if (!Number.isFinite(rawTime)) return null;
                  const displayValue =
                    value != null && Number.isFinite(Number(value)) ? Number(value).toFixed(1) : '--';

                  return (
                    <ChartTooltip
                      timeLabel={format(new Date(rawTime), 'HH:mm')}
                      rows={[
                        { label: 'SpO2', value: displayValue, unit: '%' },
                      ]}
                    />
                  );
                }}
              />
            <Area
              type="monotone"
              dataKey="value"
              stroke="hsl(var(--oxygen))"
              strokeWidth={1.2}
              fill="url(#spo2Fill)"
              dot={false}
              activeDot={{ r: 3, strokeWidth: 2, stroke: 'hsl(var(--oxygen))', fill: 'hsl(var(--background))' }}
            />
            <Line
              type="monotone"
              dataKey="smooth"
              stroke="hsl(var(--oxygen))"
              strokeWidth={0.8}
              strokeDasharray="6 3"
              dot={false}
              name="Rolling Avg"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </Card>
  );
}
