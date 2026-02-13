'use client';

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { format, startOfDay } from 'date-fns';
import { Card } from '@/components/ui/card';
import { mapHeartRateSeries } from '@/lib/chart-utils';
import type { HeartRatePoint } from '@/lib/types';

type HeartRateChartProps = {
  data: HeartRatePoint[];
  selectedDate?: Date | null;
};

type StatPillProps = {
  label: string;
  value: string;
  color: string;
};

const COLORS = {
  primary: '#ff453a',
  grid: 'rgba(148, 163, 184, 0.14)',
  text: {
    tertiary: '#8da1bd',
  },
};

function StatPill({ label, value, color }: StatPillProps) {
  return (
    <div className="inline-flex h-6 w-[104px] items-center justify-between rounded-full border border-white/10 bg-white/[0.035] px-2 backdrop-blur-[6px]">
      <div className="inline-flex min-w-0 items-center gap-1">
        <span
          className="h-1.5 w-1.5 rounded-full"
          style={{ backgroundColor: color, boxShadow: `0 0 6px ${color}4D` }}
        />
        <span className="text-[8px] font-medium uppercase tracking-[0.06em] text-slate-400/90">
          {label}
        </span>
      </div>
      <span className="truncate pl-1 text-[10px] font-semibold tabular-nums text-slate-200/95">
        {value}
      </span>
    </div>
  );
}

function ChartTitleBadge() {
  return (
    <div className="inline-flex items-center gap-1.5">
      <span className="h-1.5 w-1.5 rounded-full bg-[#ff453a] shadow-[0_0_6px_#ff453a4d]" />
      <span className="text-[10px] font-medium tracking-[0.02em] text-slate-200/90">
        Heart Rate
      </span>
    </div>
  );
}

function HeartRateMetaBadge() {
  return (
    <div className="inline-flex h-5 items-center rounded-full border border-white/10 bg-white/[0.03] px-2 text-[8px] font-medium tracking-[0.04em] text-slate-300/80 backdrop-blur-[6px]">
      1-min samples · 15-min interval
    </div>
  );
}

export function HeartRateChart({
  data,
}: HeartRateChartProps) {
  const cardClassName =
    'relative flex h-full min-h-0 flex-col overflow-hidden border-white/[0.1] bg-[linear-gradient(165deg,rgba(127,29,29,0.26)_0%,rgba(30,41,59,0.9)_45%,rgba(2,6,23,0.96)_100%)] shadow-[0_18px_44px_-30px_rgba(127,29,29,0.5)] backdrop-blur-xl';

  if (!Array.isArray(data) || data.length === 0) {
    return (
      <Card className={cardClassName}>
        <span
          className="pointer-events-none absolute left-5 right-5 top-0 h-[2px] rounded-full opacity-60"
          style={{ background: 'linear-gradient(90deg, hsl(var(--metric-hr)) 0%, transparent 50%)' }}
        />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-[radial-gradient(ellipse_at_35%_0%,rgba(255,255,255,0.06),transparent_65%)]" />
        <div className="relative z-10 flex items-center justify-between gap-4 border-b border-white/[0.05] px-5 py-2.5">
          <ChartTitleBadge />
          <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
            <HeartRateMetaBadge />
          </div>
        </div>
        <div className="relative z-10 flex-1 min-h-0 px-4 pb-3 pt-2 sm:px-5">
          <div className="flex h-full min-h-[180px] items-center justify-center rounded-[14px] border border-rose-200/15 bg-[linear-gradient(180deg,rgba(251,113,133,0.14),rgba(15,23,42,0.4)_40%,rgba(2,6,23,0.82))]">
            <p className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-0.5 text-[9px] font-medium uppercase tracking-[0.08em] text-slate-300/80">
              No heart rate data for this day
            </p>
          </div>
        </div>
      </Card>
    );
  }

  const series = mapHeartRateSeries(data);

  if (!series || series.length === 0) {
    return (
      <Card className={cardClassName}>
        <span
          className="pointer-events-none absolute left-5 right-5 top-0 h-[2px] rounded-full opacity-60"
          style={{ background: 'linear-gradient(90deg, hsl(var(--metric-hr)) 0%, transparent 50%)' }}
        />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-[radial-gradient(ellipse_at_35%_0%,rgba(255,255,255,0.06),transparent_65%)]" />
        <div className="relative z-10 flex items-center justify-between gap-4 border-b border-white/[0.05] px-5 py-2.5">
          <ChartTitleBadge />
          <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
            <HeartRateMetaBadge />
          </div>
        </div>
        <div className="relative z-10 flex-1 min-h-0 px-4 pb-3 pt-2 sm:px-5">
          <div className="flex h-full min-h-[180px] items-center justify-center rounded-[14px] border border-rose-200/15 bg-[linear-gradient(180deg,rgba(251,113,133,0.14),rgba(15,23,42,0.4)_40%,rgba(2,6,23,0.82))]">
            <p className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-0.5 text-[9px] font-medium uppercase tracking-[0.08em] text-slate-300/80">
              No heart rate data available
            </p>
          </div>
        </div>
      </Card>
    );
  }

  const avgHeartRate = Math.round(series.reduce((sum, p) => sum + p.value, 0) / series.length);
  const minHeartRate = Math.round(Math.min(...series.map(p => p.value)));
  const maxHeartRate = Math.round(Math.max(...series.map(p => p.value)));
  const statItems = [
    { label: 'Avg', value: `${avgHeartRate} bpm`, color: COLORS.primary },
    { label: 'Min', value: `${minHeartRate} bpm`, color: '#fb7185' },
    { label: 'Max', value: `${maxHeartRate} bpm`, color: '#f97316' },
  ];

  const yMin = 40;
  const yMax = Math.max(180, maxHeartRate + 10);

  const dayStart = startOfDay(new Date(series[0].rawTime)).getTime();
  const dayEnd = dayStart + 86_399_999;
  const ticks = Array.from({ length: 13 }, (_, i) => dayStart + i * 2 * 60 * 60 * 1000);

  return (
    <Card className={cardClassName}>
      {/* Accent line at top */}
      <span
        className="pointer-events-none absolute left-5 right-5 top-0 h-[2px] rounded-full opacity-60"
        style={{ background: 'linear-gradient(90deg, hsl(var(--metric-hr)) 0%, transparent 50%)' }}
      />
      {/* Radial glow */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-[radial-gradient(ellipse_at_35%_0%,rgba(255,255,255,0.06),transparent_65%)]" />

      {/* Header */}
      <div className="relative z-10 flex items-center justify-between gap-4 border-b border-white/[0.05] px-5 py-2.5">
        <div className="min-w-0">
          <ChartTitleBadge />
        </div>
        <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
          <HeartRateMetaBadge />
        </div>

        <div className="max-w-[56%] overflow-x-auto">
          <div className="flex min-w-max items-center justify-end gap-2 whitespace-nowrap">
            {statItems.map((item) => (
              <StatPill key={item.label} label={item.label} value={item.value} color={item.color} />
            ))}
          </div>
        </div>
      </div>

      {/* Chart area */}
      <div className="relative z-10 flex-1 min-h-0 px-4 pb-3 pt-2 sm:px-5">
        <div className="h-full min-h-[180px] w-full min-w-0 rounded-[14px] border border-rose-200/15 bg-[linear-gradient(180deg,rgba(251,113,133,0.14),rgba(15,23,42,0.4)_40%,rgba(2,6,23,0.82))]">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={series}
              margin={{ top: 10, right: 10, left: 2, bottom: 4 }}
            >
              <defs>
                <linearGradient id="hrGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={COLORS.primary} stopOpacity={0.28} />
                  <stop offset="100%" stopColor={COLORS.primary} stopOpacity={0} />
                </linearGradient>
              </defs>

              <CartesianGrid vertical={false} stroke={COLORS.grid} />

              <XAxis
                dataKey="rawTime"
                type="number"
                scale="time"
                domain={[dayStart, dayEnd]}
                ticks={ticks}
                padding={{ left: 6, right: 6 }}
                tickFormatter={(value) => format(new Date(value), 'HH:mm')}
                tick={{ fill: COLORS.text.tertiary, fontSize: 11 }}
                tickLine={false}
                axisLine={false}
              />

              <YAxis
                domain={[yMin, yMax]}
                tick={{ fill: COLORS.text.tertiary, fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                width={44}
              />

              <Tooltip
                cursor={{ stroke: COLORS.primary, strokeWidth: 2, strokeOpacity: 0.2 }}
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const point = payload[0].payload;

                  return (
                    <div className="rounded-xl border border-white/15 bg-slate-900/85 px-3.5 py-2.5 shadow-[0_18px_40px_-22px_rgba(0,0,0,0.9)] backdrop-blur-md">
                      <p className="mb-2 text-xs font-medium tracking-wide text-slate-500">
                        {format(new Date(point.rawTime), 'HH:mm:ss')}
                      </p>
                      <div className="flex items-center gap-2">
                        <div
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: COLORS.primary, boxShadow: `0 0 8px ${COLORS.primary}80` }}
                        />
                        <span className="text-xs text-slate-400">Heart Rate</span>
                        <span className="ml-auto font-semibold tabular-nums text-white">
                          {Math.round(point.value)}{' '}
                          <span className="text-xs font-normal text-slate-500">bpm</span>
                        </span>
                      </div>
                    </div>
                  );
                }}
              />

              <Area
                type="monotone"
                dataKey="value"
                stroke={COLORS.primary}
                strokeWidth={1.5}
                fill="url(#hrGradient)"
                dot={false}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </Card>
  );
}

export default HeartRateChart;
