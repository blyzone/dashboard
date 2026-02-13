'use client';

import { useMemo } from 'react';
import { Area, AreaChart, ResponsiveContainer, Tooltip, YAxis } from 'recharts';
import { format } from 'date-fns';
import type { TrendPoint } from '@/lib/types';

import type { MetricStatus } from '@/types/metrics';

interface TinyChartProps {
  data: TrendPoint[];
  status: MetricStatus;
}

const statusColors = {
  good: 'hsl(var(--metric-hr))',
  moderate: 'hsl(var(--metric-hrv))',
  low: 'hsl(var(--metric-pain))',
  muted: 'hsl(var(--foreground))',
  optimal: 'hsl(var(--metric-hr))',
  fair: 'hsl(var(--metric-hrv))',
  poor: 'hsl(var(--metric-pain))',
};

export function TinyChart({ data, status }: TinyChartProps) {
  const chartData = useMemo(() => {
    return data
      .map((d) => {
        const time = new Date(d.date);
        const value = typeof d.value === 'number' ? d.value : null; // Ensure value is number or null

        // Filter out invalid dates and null values
        if (isNaN(time.getTime()) || value === null) {
          return null; // Return null for invalid entries
        }
        return { time, value };
      })
      .filter((d): d is { time: Date; value: number } => d !== null); // Filter out null entries
  }, [data]);

  const color = statusColors[status] || statusColors.muted;

  if (chartData.length === 0) {
    return <div className="h-full w-full bg-muted/30 rounded-md" />;
  }

  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={chartData} margin={{ top: 2, right: 0, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id={`gradient-${status}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor={color} stopOpacity={0.3} />
            <stop offset="95%" stopColor={color} stopOpacity={0.05} />
          </linearGradient>
        </defs>
        <Tooltip
          content={({ active, payload }) => {
            if (active && payload && payload.length) {
              const data = payload[0].payload;
              // Check if data.time is a valid Date object before formatting
              if (data.time instanceof Date && !isNaN(data.time.getTime())) {
                const formattedValue = typeof data.value === 'number' ? data.value.toFixed(1) : '--';
                return (
                  <div className="rounded-lg border border-border bg-popover px-2 py-1 text-xs text-foreground shadow-sm backdrop-blur-sm">
                    <p>{`${format(data.time, 'MMM d')}: ${formattedValue}`}</p>
                  </div>
                );
              }
            }
            return null;
          }}
        />
        <YAxis domain={['dataMin - 1', 'dataMax + 1']} hide />
        <Area
          type="monotone"
          dataKey="value"
          stroke={color}
          strokeWidth={1.5}
          fillOpacity={1}
          fill={`url(#gradient-${status})`}
          dot={false}
          activeDot={{ r: 3, stroke: color, strokeWidth: 1.5, fill: 'white' }}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}