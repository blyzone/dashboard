'use client';

import { useState, useCallback, useEffect, type ReactNode } from 'react';
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { format, parseISO } from 'date-fns';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Card } from '@/components/ui/card';
import { ChartTooltip } from './charts/ChartTooltip';
import { ChartStatsBar } from './charts/ChartStatsBar';
import { cn } from '@/lib/utils';
import { METRIC_COLORS, type MetricKey } from '@/lib/metric-colors';
import type { TrendPoint } from '@/lib/types';

/** Defines trend direction polarity: for some metrics, up is bad (e.g. pain) */
const METRIC_POLARITY: Record<string, 'higher-is-better' | 'lower-is-better'> = {
  'Average HR': 'lower-is-better',
  'Total Steps': 'higher-is-better',
  'HRV (RMSSD)': 'higher-is-better',
  'SpO2': 'higher-is-better',
  'Sleep Score': 'higher-is-better',
  'Deep Sleep': 'higher-is-better',
  'Temperature': 'lower-is-better',
  'Pain Intensity': 'lower-is-better',
};

const PANEL_METRIC_KEY: Record<string, MetricKey> = {
  'Average HR': 'heart_rate',
  'Total Steps': 'steps',
  'HRV (RMSSD)': 'hrv',
  'SpO2': 'spo2',
  'Sleep Score': 'sleep',
  'Deep Sleep': 'sleep',
  'Temperature': 'temperature',
  'Pain Intensity': 'pain',
};

function computeStats(data: TrendPoint[]) {
  if (!data.length) return { min: null, max: null, avg: null };
  let min = Infinity;
  let max = -Infinity;
  let sum = 0;
  let count = 0;
  for (const p of data) {
    if (!Number.isFinite(p.value)) continue;
    min = Math.min(min, p.value);
    max = Math.max(max, p.value);
    sum += p.value;
    count++;
  }
  if (!count) return { min: null, max: null, avg: null };
  return {
    min: Math.round(min * 10) / 10,
    max: Math.round(max * 10) / 10,
    avg: Math.round((sum / count) * 10) / 10,
  };
}

function TrendChart({
  title,
  data,
  unit,
  rangeDays,
  color,
  metricKey,
  isExpanded,
  onClick,
  layoutId,
}: {
  title: string;
  data: TrendPoint[];
  unit?: string;
  rangeDays: number;
  color: string;
  metricKey: MetricKey;
  isExpanded: boolean;
  onClick: () => void;
  layoutId: string;
}) {
  const shouldReduceMotion = useReducedMotion();
  const gradientId = `trend-${metricKey}-${isExpanded ? 'exp' : 'mini'}`;
  const tickFormat =
    rangeDays <= 7 ? 'EEE' : rangeDays <= 31 ? 'MMM d' : rangeDays <= 90 ? 'MMM d' : 'MMM';

  // Current value + trend direction
  const currentValue = data.length ? data[data.length - 1].value : null;
  const previousValue = data.length > 1 ? data[data.length - 2].value : null;
  const stats = computeStats(data);

  let trendDirection: 'up' | 'down' | 'flat' = 'flat';
  if (currentValue != null && previousValue != null) {
    if (currentValue > previousValue) trendDirection = 'up';
    else if (currentValue < previousValue) trendDirection = 'down';
  }

  const polarity = METRIC_POLARITY[title] ?? 'higher-is-better';
  const isGoodTrend =
    (polarity === 'higher-is-better' && trendDirection === 'up') ||
    (polarity === 'lower-is-better' && trendDirection === 'down');
  const isBadTrend =
    (polarity === 'higher-is-better' && trendDirection === 'down') ||
    (polarity === 'lower-is-better' && trendDirection === 'up');

  const trendColor = isGoodTrend
    ? 'text-emerald-500'
    : isBadTrend
      ? 'text-red-400'
      : 'text-foreground/50';

  const TrendIcon = trendDirection === 'up' ? TrendingUp : trendDirection === 'down' ? TrendingDown : Minus;

  const formattedValue =
    currentValue != null
      ? Number.isInteger(currentValue)
        ? currentValue.toString()
        : currentValue.toFixed(1)
      : '--';

  return (
    <motion.div
      layoutId={shouldReduceMotion ? undefined : layoutId}
      onClick={onClick}
      className={cn(
        "relative overflow-hidden rounded-[var(--radius-xl)] border border-[hsl(var(--border))] bg-[hsl(var(--muted))] p-4 cursor-pointer transition-all duration-200 motion-reduce:transition-none hover:border-[hsl(var(--surface-border-hover))] hover:bg-[hsl(var(--accent))] motion-safe:hover:scale-[1.01]",
        isExpanded && "col-span-full"
      )}
    >
      <div className="pointer-events-none absolute inset-x-6 top-0 h-px bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.2),transparent)]" />
      <div className="flex items-center justify-between mb-1">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-foreground/55">{title}</p>
        <div className="flex items-center gap-1.5">
          <TrendIcon className={cn("h-3 w-3", trendColor)} />
          <span className="text-base font-semibold text-foreground metric-value">{formattedValue}</span>
          {unit && <span className="text-xs font-medium text-foreground/50">{unit}</span>}
        </div>
      </div>

      {isExpanded && (
        <div className="mb-2">
          <ChartStatsBar
            stats={[
              { label: 'Min', value: stats.min, color },
              { label: 'Avg', value: stats.avg, color },
              { label: 'Max', value: stats.max, color },
            ]}
          />
        </div>
      )}

      <div className={isExpanded ? 'h-64' : 'h-32'}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data}>
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity={0.15} />
                <stop offset="100%" stopColor={color} stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis
              dataKey="date"
              tickFormatter={(value) => {
                if (typeof value !== 'string') return '';
                try { return format(parseISO(value), tickFormat); } catch { return value; }
              }}
              stroke="hsl(var(--muted-foreground))"
              fontSize={10}
              minTickGap={18}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              stroke="hsl(var(--muted-foreground))"
              fontSize={10}
              tickLine={false}
              axisLine={false}
              width={35}
            />
            <Tooltip
              content={({ active, payload, label }) => {
                if (!active || !payload?.length || typeof label !== 'string') return null;
                const value = payload[0]?.value;
                const formattedTooltipValue: string | number | null =
                  typeof value === 'number'
                    ? Number.isFinite(value)
                      ? Number.isInteger(value)
                        ? value.toString()
                        : value.toFixed(1)
                      : null
                    : typeof value === 'string'
                      ? value
                      : null;
                return (
                  <ChartTooltip
                    timeLabel={format(parseISO(label), 'MMM d')}
                    rows={[
                      {
                        label: title,
                        value: formattedTooltipValue,
                        unit,
                      },
                    ]}
                  />
                );
              }}
            />
            <Area
              type="monotone"
              dataKey="value"
              stroke={color}
              strokeWidth={2}
              fill={`url(#${gradientId})`}
              dot={data.length <= 14 ? { r: 2, fill: color, strokeWidth: 0 } : false}
              connectNulls={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </motion.div>
  );
}

export function WeeklyTrends({
  heartRate,
  steps,
  hrv,
  spo2,
  sleep,
  deepSleep,
  temperature,
  neuropathy,
  title = 'Weekly Trend Analysis',
  subtitle = 'Rolling 7-day patterns and deviations.',
  rangeDays = 7,
  actions,
  className,
}: {
  heartRate: TrendPoint[];
  steps: TrendPoint[];
  hrv: TrendPoint[];
  spo2: TrendPoint[];
  sleep?: TrendPoint[];
  deepSleep?: TrendPoint[];
  temperature?: TrendPoint[];
  neuropathy?: TrendPoint[];
  title?: string;
  subtitle?: string;
  rangeDays?: number;
  actions?: ReactNode;
  className?: string;
}) {
  const [selectedChart, setSelectedChart] = useState<string | null>(null);

  const handleEscape = useCallback((e: KeyboardEvent) => {
    if (e.key === 'Escape') setSelectedChart(null);
  }, []);

  useEffect(() => {
    if (selectedChart) {
      document.addEventListener('keydown', handleEscape);
      return () => document.removeEventListener('keydown', handleEscape);
    }
  }, [selectedChart, handleEscape]);

  const panels: { title: string; data: TrendPoint[]; unit: string; metricKey: MetricKey }[] = [
    { title: 'Average HR', data: heartRate, unit: 'bpm', metricKey: 'heart_rate' },
    { title: 'Total Steps', data: steps, unit: 'steps', metricKey: 'steps' },
    { title: 'HRV (RMSSD)', data: hrv, unit: 'ms', metricKey: 'hrv' },
    { title: 'SpO2', data: spo2, unit: '%', metricKey: 'spo2' },
  ];

  if (sleep) {
    panels.push({ title: 'Sleep Score', data: sleep, unit: '/100', metricKey: 'sleep' });
  }

  if (deepSleep) {
    panels.push({ title: 'Deep Sleep', data: deepSleep, unit: 'min', metricKey: 'sleep' });
  }

  if (temperature) {
    panels.push({ title: 'Temperature', data: temperature, unit: '°C', metricKey: 'temperature' });
  }

  if (neuropathy) {
    panels.push({ title: 'Pain Intensity', data: neuropathy, unit: '/10', metricKey: 'pain' });
  }

  return (
    <Card className={cn('relative overflow-hidden', className)}>
      <div className="relative z-10 flex h-full flex-col">
        <div className="flex flex-wrap items-start justify-between gap-4 px-5 pt-5 pb-4 border-b border-[hsl(var(--border))]">
          <div>
            <p className="section-title-sm">{title}</p>
            <p className="section-subtitle">{subtitle}</p>
          </div>
          {actions ? <div>{actions}</div> : null}
        </div>
        <div className="flex-1 min-h-0 px-5 py-5">
          <AnimatePresence mode="popLayout">
            <div className="grid flex-1 min-h-0 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {panels.map((panel) => {
                const color = METRIC_COLORS[panel.metricKey].hsl;
                const isExpanded = selectedChart === panel.title;
                return (
                  <TrendChart
                    key={panel.title}
                    title={panel.title}
                    data={panel.data}
                    unit={panel.unit}
                    rangeDays={rangeDays}
                    color={color}
                    metricKey={panel.metricKey}
                    isExpanded={isExpanded}
                    onClick={() => setSelectedChart(isExpanded ? null : panel.title)}
                    layoutId={`trend-${panel.title}`}
                  />
                );
              })}
            </div>
          </AnimatePresence>
        </div>
      </div>
    </Card>
  );
}
