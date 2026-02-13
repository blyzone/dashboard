'use client';

import React, { useEffect, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertTriangle, Brain, Zap, Activity } from 'lucide-react';
import { cn } from '@/lib/utils';

/* ── Types ── */

interface Insight {
  time: string;
  insight_type: string;
  title: string;
  description: string;
  severity: 'low' | 'medium' | 'high' | 'info';
  confidence: number;
  actionable: boolean;
  metadata?: any;
}

interface Correlation {
  sleep_efficiency?: number;
  average_pain?: number;
  correlation_strength?: string;
  confidence_score?: number;
}

/* ── Fetch helper ── */

const REQUEST_TIMEOUT_MS = 8_000;

async function fetchWithTimeout(input: string, timeoutMs = REQUEST_TIMEOUT_MS) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(input, { signal: controller.signal, cache: 'no-store' });
  } finally {
    clearTimeout(timeoutId);
  }
}

/* ── Severity config ── */

const SEVERITY_ACCENT: Record<string, { dot: string; border: string; bg: string; text: string }> = {
  high: { dot: 'bg-rose-400', border: 'border-rose-400/20', bg: 'bg-rose-400/[0.06]', text: 'text-rose-300/90' },
  medium: { dot: 'bg-amber-400', border: 'border-amber-400/20', bg: 'bg-amber-400/[0.06]', text: 'text-amber-300/90' },
  low: { dot: 'bg-blue-400', border: 'border-blue-400/20', bg: 'bg-blue-400/[0.06]', text: 'text-blue-300/90' },
  info: { dot: 'bg-slate-400', border: 'border-white/[0.06]', bg: 'bg-white/[0.03]', text: 'text-slate-300/80' },
};

function getInsightIcon(type: string) {
  switch (type) {
    case 'correlation': return <Brain className="w-3.5 h-3.5 shrink-0" />;
    case 'treatment_timing': return <Zap className="w-3.5 h-3.5 shrink-0" />;
    case 'anomaly': return <AlertTriangle className="w-3.5 h-3.5 shrink-0" />;
    default: return <Brain className="w-3.5 h-3.5 shrink-0" />;
  }
}

/* ── Insight row ── */

const InsightRow = React.memo(function InsightRow({ insight }: { insight: Insight }) {
  const sev = SEVERITY_ACCENT[insight.severity] ?? SEVERITY_ACCENT.info;
  return (
    <div className={cn('rounded-xl border px-3 py-2.5 backdrop-blur-[6px]', sev.border, sev.bg)}>
      <div className="flex items-start gap-2.5">
        <div className={cn('mt-1 h-1.5 w-1.5 shrink-0 rounded-full', sev.dot)} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className={cn('opacity-60', sev.text)}>{getInsightIcon(insight.insight_type)}</span>
            <p className="truncate text-[12px] font-semibold text-slate-100/90">{insight.title}</p>
          </div>
          <p className="mt-0.5 text-[10px] leading-relaxed text-slate-300/60">{insight.description}</p>
          <div className="mt-1.5 flex items-center gap-2">
            <span className="text-[9px] font-mono tabular-nums text-slate-500/60">
              {new Date(insight.time).toLocaleDateString()}
            </span>
            {insight.actionable && (
              <span className="inline-flex h-4 items-center rounded-full border border-blue-400/20 bg-blue-400/[0.08] px-1.5 text-[8px] font-semibold text-blue-300/80">
                Actionable
              </span>
            )}
            {insight.confidence > 0 && (
              <span className="text-[9px] font-mono tabular-nums text-slate-500/50">
                {(insight.confidence * 100).toFixed(0)}%
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
});

/* ── Correlation mini-card ── */

function CorrelationSection({ correlation }: { correlation: Correlation | null }) {
  if (!correlation) return null;

  const strength = correlation.correlation_strength?.replace(/_/g, ' ') ?? 'unknown';
  const conf = correlation.confidence_score ?? 0;
  const isStrong = conf > 0.8;

  return (
    <div className="space-y-2">
      <p className="text-[9px] font-semibold uppercase tracking-[0.22em] text-white/25 px-0.5">Correlation</p>
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-lg border border-white/[0.06] bg-white/[0.03] px-3 py-2 text-center backdrop-blur-[4px]">
          <p className="text-[16px] font-bold tabular-nums text-slate-100/90">
            {correlation.sleep_efficiency != null ? `${correlation.sleep_efficiency}%` : '--'}
          </p>
          <p className="mt-0.5 text-[8px] font-semibold uppercase tracking-wider text-white/30">Sleep eff.</p>
        </div>
        <div className="rounded-lg border border-white/[0.06] bg-white/[0.03] px-3 py-2 text-center backdrop-blur-[4px]">
          <p className="text-[16px] font-bold tabular-nums text-slate-100/90">
            {correlation.average_pain != null ? correlation.average_pain.toFixed(1) : '--'}
          </p>
          <p className="mt-0.5 text-[8px] font-semibold uppercase tracking-wider text-white/30">Avg pain</p>
        </div>
      </div>
      <div className={cn(
        'rounded-lg border px-3 py-2 backdrop-blur-[4px]',
        isStrong ? 'border-rose-400/15 bg-rose-400/[0.04]' : 'border-amber-400/15 bg-amber-400/[0.04]',
      )}>
        <div className="flex items-center justify-between gap-2">
          <span className={cn(
            'text-[11px] font-semibold capitalize',
            isStrong ? 'text-rose-300/80' : 'text-amber-300/80',
          )}>
            {strength}
          </span>
          <span className="text-[10px] font-mono tabular-nums text-slate-400/60">
            {(conf * 100).toFixed(0)}% conf
          </span>
        </div>
      </div>
    </div>
  );
}

/* ── Skeleton ── */

function InsightsSkeleton() {
  return (
    <div className="space-y-2">
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="rounded-xl border border-white/[0.06] bg-white/[0.03] px-3 py-2.5">
          <div className="flex items-start gap-2.5">
            <Skeleton className="mt-1 h-1.5 w-1.5 rounded-full" />
            <div className="flex-1 space-y-1.5">
              <Skeleton className="h-3 w-2/3" />
              <Skeleton className="h-2.5 w-full" />
              <Skeleton className="h-2 w-1/4" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ── Main panel ── */

export const InsightsPanel: React.FC<{
  compact?: boolean;
  className?: string;
  title?: string;
  fallback?: string[];
}> = ({ compact = false, className, title = 'Insights', fallback }) => {
  const [insights, setInsights] = useState<Insight[]>([]);
  const [loading, setLoading] = useState(true);
  const [correlation, setCorrelation] = useState<Correlation | null>(null);

  useEffect(() => {
    loadInsights();
    loadCorrelation();
  }, []);

  const loadInsights = async () => {
    try {
      const res = await fetchWithTimeout('/api/insights');
      if (res.ok) {
        const data = await res.json();
        setInsights(Array.isArray(data) ? data : []);
      }
    } catch {
      /* silent */
    } finally {
      setLoading(false);
    }
  };

  const loadCorrelation = async () => {
    try {
      const res = await fetchWithTimeout('/api/correlations');
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) setCorrelation(data[0]);
      }
    } catch {
      /* silent */
    }
  };

  const hasContent = insights.length > 0 || correlation != null;

  const visibleInsights = compact ? insights.slice(0, 3) : insights.slice(0, 5);

  return (
    <Card className={cn(
      'relative min-h-0 overflow-hidden',
      'border-white/[0.10]',
      'bg-[linear-gradient(165deg,rgba(148,163,184,0.08)_0%,rgba(30,41,59,0.70)_46%,rgba(2,6,23,0.92)_100%)]',
      'shadow-[0_18px_44px_-30px_rgba(148,163,184,0.20)] backdrop-blur-xl',
      className,
    )}>
      {/* Top accent line */}
      <span
        className="pointer-events-none absolute left-5 right-5 top-0 h-[2px] rounded-full opacity-50"
        style={{ background: 'linear-gradient(90deg, hsl(var(--primary)) 0%, transparent 50%)' }}
      />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-[radial-gradient(ellipse_at_35%_0%,rgba(255,255,255,0.05),transparent_65%)]" />

      {/* Header */}
      <div className="relative z-10 px-4 py-3 border-b border-white/[0.06]">
        <div className="flex items-center gap-2">
          <Activity className="h-3.5 w-3.5 text-slate-400/60" />
          <p className="text-[11px] font-medium tracking-[0.02em] text-slate-200/80">{title}</p>
        </div>
      </div>

      {/* Body */}
      <div className={cn(
        'relative z-10 flex flex-col gap-4 px-4 py-3',
        compact ? 'overflow-hidden' : 'overflow-y-auto max-h-[480px]',
      )}>
        {loading ? (
          <InsightsSkeleton />
        ) : !hasContent ? (
          <div className={cn('text-left', compact ? 'py-2' : 'py-6')}>
            {(fallback?.length ?? 0) > 0 ? (
              <div className="space-y-2">
                {fallback!.slice(0, compact ? 3 : 5).map((line, idx) => (
                  <div key={idx} className="rounded-xl border border-white/[0.06] bg-white/[0.03] px-3 py-2.5">
                    <p className="text-[11px] leading-relaxed text-slate-200/75">{line}</p>
                  </div>
                ))}
                <p className="px-0.5 text-[10px] text-slate-500/50">More insights appear when analytics finishes its next run.</p>
              </div>
            ) : (
              <div className="py-8 text-center">
                <p className="text-[11px] text-slate-400/50">No insights yet</p>
                <p className="mt-1 text-[10px] text-slate-500/40">Analysis runs daily at 6 AM</p>
              </div>
            )}
          </div>
        ) : (
          <>
            {/* Correlation */}
            <CorrelationSection correlation={correlation} />

            {/* Insights list */}
            {insights.length > 0 && (
              <div className="space-y-2">
                <p className="text-[9px] font-semibold uppercase tracking-[0.22em] text-white/25 px-0.5">Recent</p>
                {visibleInsights.map((insight, i) => (
                  <InsightRow key={`${insight.insight_type}-${i}`} insight={insight} />
                ))}
                {insights.length > visibleInsights.length && (
                  <span className="inline-flex h-5 items-center rounded-full border border-white/10 bg-white/[0.03] px-2 text-[9px] font-semibold text-slate-300/60">
                    +{insights.length - visibleInsights.length} more
                  </span>
                )}
              </div>
            )}

            {/* System status — compact inline */}
            <div className="flex items-center gap-2 px-0.5">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.5)]" />
              <span className="text-[10px] text-emerald-300/70">Analytics active</span>
            </div>
          </>
        )}
      </div>
    </Card>
  );
};
