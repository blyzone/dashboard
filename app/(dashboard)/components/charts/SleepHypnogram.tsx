'use client';

import * as React from 'react';
import {
  Line,
  LineChart,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Brush,
} from 'recharts';
import { format } from 'date-fns';
import { ChartTooltip } from './ChartTooltip';
import { mapSleepHypnogram, SLEEP_STAGE_COLORS, SLEEP_STAGE_ORDER } from '@/lib/chart-utils';
import type { SleepStageEvent } from '@/lib/types';

const STAGE_TICKS = [0, 1, 2, 3] as const;

const STAGE_INDEX: Record<string, number> = Object.fromEntries(
  SLEEP_STAGE_ORDER.map((stage, idx) => [stage, idx]),
);

function stageLabel(value: number) {
  return SLEEP_STAGE_ORDER[value] ?? '';
}


type SleepHypnogramProps = {
  events: SleepStageEvent[];
};

export function SleepHypnogram({ events }: SleepHypnogramProps) {
  const chartData = React.useMemo(() => mapSleepHypnogram(events), [events]);

  const xTickFormatter = React.useCallback((value: number) => format(new Date(value), 'HH:mm'), []);
  const yTickFormatter = React.useCallback((value: number) => stageLabel(value), []);

  const hasData = chartData?.length > 0;

  return (
    <div className="h-full min-h-[200px] w-full">
      {hasData ? (
        <div className="h-full w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 10, right: 2, left: 0, bottom: 8 }}>
              <defs>
                <filter id="sleepLineShadow" x="-20%" y="-20%" width="140%" height="140%">
                  <feDropShadow dx="0" dy="1" stdDeviation="2" floodOpacity="0.2" />
                </filter>
              </defs>
              {events.map((event, idx) => {
                const stageIndex = STAGE_INDEX[event.stage];
                if (stageIndex == null) return null;

                const start = new Date(event.time).getTime();
                const end = start + event.duration_seconds * 1000;

                return (
                  <ReferenceArea
                    key={`${event.time}-${idx}`}
                    x1={start}
                    x2={end}
                    y1={stageIndex - 0.5}
                    y2={stageIndex + 0.5}
                    fill={SLEEP_STAGE_COLORS[event.stage]}
                    fillOpacity={0.5}
                  />
                );
              })}

              <XAxis
                dataKey="rawTime"
                tickFormatter={xTickFormatter}
                stroke="hsl(var(--muted-foreground))"
                fontSize={10}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                domain={[-0.5, 3.5]}
                ticks={[...STAGE_TICKS]}
                tickFormatter={yTickFormatter}
                stroke="hsl(var(--muted-foreground))"
                fontSize={10}
                tickLine={false}
                axisLine={false}
                width={36}
              />

              <Tooltip
                content={({ active, payload, label }) => {
                  if (!active || !payload?.length) return null;
                  const val = Number(payload[0].value);
                  const stage = stageLabel(val);

                  // Find the event at this time
                  const eventTime = new Date(label as number);
                  const event = events.find(e => {
                    const startTime = new Date(e.time);
                    const endTime = new Date(startTime.getTime() + e.duration_seconds * 1000);
                    return eventTime >= startTime && eventTime <= endTime;
                  });

                  return (
                    <ChartTooltip
                      timeLabel={format(new Date(label as number), 'HH:mm')}
                      rows={[
                        { label: 'Stage', value: stage },
                        event ? { label: 'Duration', value: Math.round(event.duration_seconds / 60), unit: 'min' } : { label: 'Duration', value: null, unit: 'min' },
                      ]}
                    />
                  );
                }}
              />

              <Line
                type="stepAfter"
                dataKey="value"
                stroke="hsl(var(--sleep))"
                strokeWidth={1.2}
                dot={false}
                isAnimationActive={true}
                animationDuration={1200}
                filter="url(#sleepLineShadow)"
              />

              {/* Add brush for zooming on longer sleep periods */}
              {chartData.length > 50 && (
                <Brush
                  dataKey="rawTime"
                  height={30}
                  stroke="hsl(var(--border))"
                  travellerWidth={5}
                  tickFormatter={(value) => format(new Date(value), 'HH:mm')}
                />
              )}
            </LineChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="flex h-full items-center justify-center rounded-[16px] border border-[hsl(var(--border))] bg-[hsl(var(--muted))]">
          <p className="section-kicker">Insufficient Stage Data</p>
        </div>
      )}
    </div>
  );
}
