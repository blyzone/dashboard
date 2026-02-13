'use client';

import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';
import { format, startOfDay } from 'date-fns';
import { Card } from '@/components/ui/card';
import { mapStepsSeries } from '@/lib/chart-utils';
import type { StepsPoint } from '@/lib/types';
import type { AdaptiveStepsPlan } from '@/lib/adaptive-steps';
import {
  Tooltip as UiTooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

type StepsChartProps = {
  data: StepsPoint[];
  selectedDate?: Date | null;
  adaptivePlan?: AdaptiveStepsPlan | null;
};

type StatPillProps = {
  label: string;
  value: string;
  color: string;
};

type StepBarShapeProps = {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
};

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function formatStepsCompact(value: number) {
  if (!Number.isFinite(value)) return '--';
  if (value < 1000) return `${Math.round(value)}`;
  if (value < 10_000) return `${(value / 1000).toFixed(1)}k`;
  return `${Math.round(value / 1000)}k`;
}

const COLORS = {
  primary: '#34c759',
  barMid: '#3fdd73',
  barLight: '#aaf7bf',
  barEdge: 'rgba(214, 255, 224, 0.28)',
  grid: 'rgba(148, 163, 184, 0.12)',
  border: 'rgba(255, 255, 255, 0.05)',
  text: {
    primary: '#FFFFFF',
    secondary: '#94A3B8',
    tertiary: '#8da1bd',
    quaternary: '#475569',
  }
};

function StatPill({ label, value, color }: StatPillProps) {
  return (
    <div className="inline-flex h-6 min-w-[88px] items-center justify-between rounded-full border border-white/10 bg-white/[0.035] px-2 backdrop-blur-[6px]">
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
      <span className="h-1.5 w-1.5 rounded-full bg-[#34c759] shadow-[0_0_6px_#34c7594d]" />
      <span className="text-[10px] font-medium tracking-[0.02em] text-slate-200/90">
        Steps
      </span>
    </div>
  );
}

function StepsMetaBadge({ hasLearning }: { hasLearning: boolean }) {
  return (
    <div className="inline-flex h-5 items-center rounded-full border border-white/10 bg-white/[0.03] px-2 text-[8px] font-medium tracking-[0.04em] text-slate-300/80 backdrop-blur-[6px]">
      {hasLearning ? '15-min intervals · adaptive learning' : '15-min intervals · noise filter'}
    </div>
  );
}

function StepsBarShape({ x, y, width, height }: StepBarShapeProps) {
  if (!isFiniteNumber(x) || !isFiniteNumber(y) || !isFiniteNumber(width) || !isFiniteNumber(height)) {
    return null;
  }

  const safeWidth = Math.max(1, width);
  const safeHeight = Math.max(0, height);

  if (safeHeight <= 0) return null;
  if (safeHeight < 2.2) return null;

  const radius = Math.min(4, safeWidth / 2);
  const highlightHeight = Math.max(1, Math.min(3, safeHeight * 0.2));
  const highlightWidth = Math.max(0, safeWidth - 1.2);

  return (
    <g filter="url(#stepsBarGlow)">
      <rect
        x={x}
        y={y}
        width={safeWidth}
        height={safeHeight}
        rx={radius}
        ry={radius}
        fill="url(#stepsBarGradient)"
        stroke={COLORS.barEdge}
        strokeWidth={0.45}
      />
      {highlightWidth > 0 ? (
        <rect
          x={x + 0.6}
          y={y + 0.5}
          width={highlightWidth}
          height={highlightHeight}
          rx={Math.min(2.5, highlightWidth / 2)}
          ry={Math.min(2.5, highlightWidth / 2)}
          fill="url(#stepsBarHighlight)"
          opacity={0.75}
        />
      ) : null}
    </g>
  );
}

export function StepsChart({ data, adaptivePlan }: StepsChartProps) {
  const cardClassName =
    'relative flex h-full min-h-0 flex-col overflow-hidden border-white/[0.1] bg-[linear-gradient(165deg,rgba(21,128,61,0.24)_0%,rgba(30,41,59,0.9)_45%,rgba(2,6,23,0.96)_100%)] shadow-[0_18px_44px_-30px_rgba(21,128,61,0.5)] backdrop-blur-xl';

  const plan = adaptivePlan ?? null;
  const hasLearning = Boolean(plan?.signals?.some((s) => s.label === 'Learned cap'));

  if (!Array.isArray(data) || data.length === 0) {
    return (
      <Card className={cardClassName}>
        <span
          className="pointer-events-none absolute left-5 right-5 top-0 h-[2px] rounded-full opacity-60"
          style={{ background: 'linear-gradient(90deg, hsl(var(--metric-steps)) 0%, transparent 50%)' }}
        />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-[radial-gradient(ellipse_at_35%_0%,rgba(255,255,255,0.06),transparent_65%)]" />
        <div className="relative z-10 flex items-center justify-between gap-4 border-b border-white/[0.05] px-5 py-2.5">
          <ChartTitleBadge />
          <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
            <StepsMetaBadge hasLearning={hasLearning} />
          </div>
        </div>
        <div className="relative z-10 flex-1 min-h-0 px-4 pb-3 pt-2 sm:px-5">
          <div className="flex h-full min-h-[180px] items-center justify-center rounded-[14px] border border-emerald-200/15 bg-[linear-gradient(180deg,rgba(74,222,128,0.16),rgba(15,23,42,0.42)_40%,rgba(2,6,23,0.82))]">
            <p className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-0.5 text-[9px] font-medium uppercase tracking-[0.08em] text-slate-300/80">
              No steps data available
            </p>
          </div>
        </div>
      </Card>
    );
  }

  const chartData = mapStepsSeries(data);

  if (!chartData || chartData.length === 0) {
    return (
      <Card className={cardClassName}>
        <span
          className="pointer-events-none absolute left-5 right-5 top-0 h-[2px] rounded-full opacity-60"
          style={{ background: 'linear-gradient(90deg, hsl(var(--metric-steps)) 0%, transparent 50%)' }}
        />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-[radial-gradient(ellipse_at_35%_0%,rgba(255,255,255,0.06),transparent_65%)]" />
        <div className="relative z-10 flex items-center justify-between gap-4 border-b border-white/[0.05] px-5 py-2.5">
          <ChartTitleBadge />
          <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
            <StepsMetaBadge hasLearning={hasLearning} />
          </div>
        </div>
        <div className="relative z-10 flex-1 min-h-0 px-4 pb-3 pt-2 sm:px-5">
          <div className="flex h-full min-h-[180px] items-center justify-center rounded-[14px] border border-emerald-200/15 bg-[linear-gradient(180deg,rgba(74,222,128,0.16),rgba(15,23,42,0.42)_40%,rgba(2,6,23,0.82))]">
            <p className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-0.5 text-[9px] font-medium uppercase tracking-[0.08em] text-slate-300/80">
              No steps data available
            </p>
          </div>
        </div>
      </Card>
    );
  }

  let cumulativeTotal = 0;
  const processedData = chartData.map((point, idx) => {
    const src = data[idx];
    const fromSqlCumulative =
      src && typeof src.cumulative_active === 'number' && Number.isFinite(src.cumulative_active)
        ? src.cumulative_active
        : null;

    const activeValue =
      src && 'activeValue' in src
        ? src.activeValue ?? null
        : point.isNoise
          ? null
          : point.value;

    const lowValue =
      src && 'lowValue' in src
        ? src.lowValue ?? null
        : point.isNoise
          ? point.value
          : null;

    const cumulative = (() => {
      if (fromSqlCumulative != null) {
        cumulativeTotal = fromSqlCumulative;
        return fromSqlCumulative;
      }
      if (typeof activeValue === 'number' && Number.isFinite(activeValue)) {
        cumulativeTotal += activeValue;
      }
      return cumulativeTotal;
    })();

    return {
      ...point,
      cumulative,
      activeValue,
      lowValue,
    };
  });

  const totalSteps = processedData[processedData.length - 1]?.cumulative || 0;

  const zoneStatus: 'below' | 'within' | 'above' | 'unknown' = !plan
    ? 'unknown'
    : totalSteps < plan.minSteps
      ? 'below'
      : totalSteps > plan.capSteps
        ? 'above'
        : 'within';

  const zoneColor =
    zoneStatus === 'within'
      ? '#32D74B'
      : zoneStatus === 'below'
        ? '#FBBF24'
        : zoneStatus === 'above'
          ? '#FF453A'
          : '#94A3B8';

  const zoneLabel = plan ? `${formatStepsCompact(plan.minSteps)}–${formatStepsCompact(plan.capSteps)}` : '--';
  const paceLabel =
    plan?.recommendedPacePerHour != null
      ? `${formatStepsCompact(plan.recommendedPacePerHour)}/hr`
      : '--';

  const statItems = [
    { label: 'Active', value: totalSteps.toLocaleString('en-US'), color: '#32D74B' },
    { label: 'Zone', value: zoneLabel, color: zoneColor },
    { label: 'Pace', value: paceLabel, color: '#A7F3D0' },
  ];

  const dayStart = startOfDay(new Date(processedData[0].rawTime)).getTime();
  const dayEnd = dayStart + 24 * 60 * 60 * 1000 - 1;
  const ticks = Array.from({ length: 13 }, (_, i) => dayStart + i * 2 * 60 * 60 * 1000);
  const pointCount = processedData.length;
  const barSize = pointCount > 260 ? 3 : pointCount > 180 ? 4 : pointCount > 100 ? 5 : 6;
  const barCategoryGap = pointCount > 260 ? '0%' : pointCount > 180 ? '2%' : pointCount > 100 ? '6%' : '10%';

  const formatStepsTick = (value: number) => {
    if (value < 1000) return `${value}`;
    const rounded = Math.round(value / 1000);
    return `${rounded}k`;
  };

  const zoneProgress = plan?.capSteps ? Math.max(0, Math.min(1.25, totalSteps / plan.capSteps)) : null;
  const minMarker = plan?.capSteps ? Math.max(0, Math.min(1, plan.minSteps / plan.capSteps)) : null;

  return (
    <Card className={cardClassName}>
      {/* Accent line at top */}
      <span
        className="pointer-events-none absolute left-5 right-5 top-0 h-[2px] rounded-full opacity-60"
        style={{ background: 'linear-gradient(90deg, hsl(var(--metric-steps)) 0%, transparent 50%)' }}
      />
      {/* Radial glow */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-[radial-gradient(ellipse_at_35%_0%,rgba(255,255,255,0.06),transparent_65%)]" />

      {/* Header */}
      <div className="relative z-10 flex items-center justify-between gap-4 border-b border-white/[0.05] px-5 py-2.5">
        <div className="min-w-0">
          <ChartTitleBadge />
        </div>
        <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
          <StepsMetaBadge hasLearning={hasLearning} />
        </div>
        <div className="max-w-[56%] overflow-x-auto">
          <div className="flex min-w-max items-center justify-end gap-2 whitespace-nowrap">
            <TooltipProvider>
              {statItems.map((item) => {
                const pill = (
                  <StatPill key={item.label} label={item.label} value={item.value} color={item.color} />
                );

                if (item.label !== 'Zone' || !plan) return pill;

                const details = plan.signals
                  .slice(0, 5)
                  .map((s) => `${s.label}: ${s.value}`)
                  .join('\n');

                return (
                  <UiTooltip key={item.label}>
                    <TooltipTrigger asChild>
                      <div className="cursor-help">{pill}</div>
                    </TooltipTrigger>
                    <TooltipContent className="whitespace-pre-line">
                      <div className="text-[11px] leading-snug">
                        <div className="mb-1 font-semibold text-white/90">Adaptive zone inputs</div>
                        <div className="text-white/75">{details}</div>
                      </div>
                    </TooltipContent>
                  </UiTooltip>
                );
              })}
            </TooltipProvider>
          </div>
        </div>
      </div>

      {/* Chart area */}
      <div className="relative z-10 flex flex-1 flex-col min-h-0 px-4 pb-3 pt-2 sm:px-5">
        {plan && zoneProgress != null ? (
          <div className="mb-1.5 flex items-center gap-3 rounded-[10px] border border-white/10 bg-white/[0.03] px-3 py-1.5">
            <div className="flex items-center gap-2 text-[9px] font-semibold uppercase tracking-[0.1em] text-slate-400/80">
              <span>Zone</span>
              <span className="text-[11px] normal-case tracking-normal text-slate-200/95">
                {formatStepsCompact(plan.minSteps)}–{formatStepsCompact(plan.capSteps)}
                {zoneStatus === 'within'
                  ? ' (in range)'
                  : zoneStatus === 'below'
                    ? ' (below)'
                    : zoneStatus === 'above'
                      ? ' (over cap)'
                      : ''}
              </span>
            </div>
            <div className="relative h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
              <div
                className="absolute inset-y-0 left-0 rounded-full bg-[linear-gradient(90deg,rgba(52,199,89,0.45),rgba(52,199,89,0.95))]"
                style={{ width: `${Math.min(100, zoneProgress * 100)}%` }}
              />
              {minMarker != null ? (
                <div
                  className="absolute inset-y-0 w-[2px] bg-amber-300/80 shadow-[0_0_10px_rgba(251,191,36,0.35)]"
                  style={{ left: `${minMarker * 100}%` }}
                  aria-hidden="true"
                />
              ) : null}
            </div>
            <div className="text-[9px] font-semibold uppercase tracking-[0.1em] text-slate-400/80">
              <span className="text-[11px] normal-case tracking-normal text-slate-200/95">{Math.round(plan.readiness * 100)}%</span> ready
            </div>
          </div>
        ) : null}
        <div className="flex-1 min-h-0 w-full min-w-0 rounded-[14px] border border-emerald-200/15 bg-[linear-gradient(180deg,rgba(74,222,128,0.16),rgba(15,23,42,0.42)_40%,rgba(2,6,23,0.82))]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={processedData}
              barGap={0}
              barCategoryGap={barCategoryGap}
              margin={{ top: 10, right: 6, left: 0, bottom: 4 }}
            >
              <defs>
                <linearGradient id="stepsBarGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={COLORS.barLight} stopOpacity={0.96} />
                  <stop offset="48%" stopColor={COLORS.barMid} stopOpacity={0.92} />
                  <stop offset="100%" stopColor={COLORS.primary} stopOpacity={0.84} />
                </linearGradient>
                <linearGradient id="stepsBarHighlight" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity={0.74} />
                  <stop offset="100%" stopColor="#ffffff" stopOpacity={0.05} />
                </linearGradient>
                <filter id="stepsBarGlow" x="-40%" y="-20%" width="180%" height="160%">
                  <feDropShadow dx="0" dy="0.6" stdDeviation="0.9" floodColor="#5de582" floodOpacity="0.22" />
                </filter>
              </defs>
              <CartesianGrid stroke={COLORS.grid} vertical={false} />

              <XAxis
                dataKey="rawTime"
                type="number"
                scale="time"
                domain={[dayStart, dayEnd]}
                ticks={ticks}
                padding={{ left: 2, right: 2 }}
                tickFormatter={(value) => format(new Date(value), 'HH:mm')}
                tick={{ fill: COLORS.text.tertiary, fontSize: 11 }}
                tickLine={false}
                axisLine={false}
              />

              <YAxis
                tickFormatter={formatStepsTick}
                tick={{ fill: COLORS.text.tertiary, fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                width={44}
              />

              <RechartsTooltip
                cursor={false}
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const point = payload[0]?.payload;
                  if (!point) return null;

                  const steps = Math.round(point.value);
                  const timeLabel = format(new Date(point.rawTime), 'HH:mm:ss');
                  const excluded = Boolean(point.isNoise);

                  return (
                    <div className="rounded-xl border border-white/15 bg-slate-900/85 px-3.5 py-2.5 shadow-[0_18px_40px_-22px_rgba(0,0,0,0.9)] backdrop-blur-md">
                      <p className="mb-2 text-xs font-medium tracking-wide text-slate-500">
                        {timeLabel}
                      </p>
                      <div className="flex justify-between gap-4">
                        <div className="flex items-center gap-2">
                          <div
                            className="h-2 w-2 rounded-full"
                            style={{
                              backgroundColor: excluded ? 'rgba(148,163,184,0.75)' : '#32D74B',
                              boxShadow: excluded ? 'none' : '0 0 8px #32D74B80',
                            }}
                          />
                          <span className="text-xs text-slate-400">Steps</span>
                        </div>
                        <span className="font-semibold tabular-nums text-white">
                          {steps.toLocaleString()}
                        </span>
                      </div>
                      {excluded ? (
                        <p className="mt-1.5 text-[10px] text-slate-500">Below 60; excluded from totals</p>
                      ) : null}
                    </div>
                  );
                }}
              />

              <Bar
                dataKey="lowValue"
                stackId="steps"
                fill="rgba(203, 213, 225, 0.16)"
                stroke="rgba(203, 213, 225, 0.2)"
                strokeWidth={0.35}
                radius={[3, 3, 1, 1]}
                barSize={barSize}
                activeBar={false}
                isAnimationActive={false}
              />

              <Bar
                dataKey="activeValue"
                stackId="steps"
                shape={<StepsBarShape />}
                barSize={barSize}
                minPointSize={0}
                activeBar={false}
                isAnimationActive={false}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </Card>
  );
}
