'use client';

import { useMemo } from 'react';
import { format } from 'date-fns';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle } from 'lucide-react';

import { useDashboardDate } from '@/components/DashboardDateContext';
import {
  fetchHrv,
  fetchSleep,
  fetchSpo2,
  fetchSummary,
  fetchTemperature,
  fetchNeuropathy,
  fetchTrends,
  fetchQuestionnaireData,
} from '@/lib/health-data';
import {
  calculateSleepScore,
  calculateHrvRecoveryStatus,
  calculateAfiyahBalance,
  normalizeSleepDurationToMs,
} from '@/lib/health-calculations';
import { HEALTH_THRESHOLDS } from '@/lib/constants';
import { Card } from '@/components/ui/card';
import { PageDateHeader } from './components/PageDateHeader';
import { InsightsPanel } from './components/InsightsPanel';
import type { MetricStatus } from '@/types/metrics';

/* ── helpers ────────────────────────────────────────────── */

function coerceNumber(value: unknown) {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function extractValues(data: { value?: unknown }[]): number[] {
  return data.map((d) => coerceNumber(d.value)).filter((v): v is number => v != null);
}

const SYMPTOM_SCORE_FIELDS = [
  { key: 'brain_fog', label: 'Brain Fog' },
  { key: 'breathing_swallowing', label: 'Breathing' },
  { key: 'energy_pem', label: 'Energy' },
  { key: 'pots_dizziness', label: 'Orthostatic' },
  { key: 'recovery_sense', label: 'Autonomic' },
  { key: 'pain_nerve', label: 'Nerve Pain' },
  { key: 'mental_state', label: 'Mental State' },
  { key: 'tinnitus', label: 'Tinnitus' },
] as const;

const SENSATION_SCORE_FIELDS = [
  { key: 'burning', label: 'Burning' },
  { key: 'tingling', label: 'Tingling' },
  { key: 'numbness', label: 'Numbness' },
  { key: 'temp_sensitivity', label: 'Temp' },
  { key: 'fatigue', label: 'Fatigue' },
] as const;

type QuestionnaireEntry = {
  time: string;
  source: string | null;
  answers: Record<string, string>;
};

type SymptomScoreItem = {
  key: (typeof SYMPTOM_SCORE_FIELDS)[number]['key'];
  label: (typeof SYMPTOM_SCORE_FIELDS)[number]['label'];
  score: number;
};

type SensationScoreItem = {
  key: (typeof SENSATION_SCORE_FIELDS)[number]['key'];
  label: (typeof SENSATION_SCORE_FIELDS)[number]['label'];
  score: number;
};

function parseSymptomScore(value: unknown) {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return Math.max(0, Math.min(10, value));
  }
  if (typeof value === 'string') {
    const match = value.match(/-?\d+(\.\d+)?/);
    if (!match) return null;
    const parsed = Number(match[0]);
    if (!Number.isFinite(parsed)) return null;
    return Math.max(0, Math.min(10, parsed));
  }
  return null;
}

function formatTimeLabel(value: string | null | undefined) {
  if (!value) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return format(parsed, 'HH:mm');
}

/* ── sparkline ──────────────────────────────────────────── */

function Sparkline({ values, color }: { values: number[]; color: string }) {
  if (values.length < 2) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const W = 56;
  const H = 20;
  const pts = values
    .map((v, i) => {
      const x = (i / (values.length - 1)) * W;
      const y = H - 1 - ((v - min) / range) * (H - 2);
      return `${x},${y}`;
    })
    .join(' ');
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} fill="none" className="shrink-0 opacity-50">
      <polyline
        points={pts}
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function getTrendDelta(values: number[]) {
  if (values.length < 2) return null;
  const last = values[values.length - 1];
  const prev = values[values.length - 2];
  if (!Number.isFinite(last) || !Number.isFinite(prev)) return null;
  const delta = last - prev;
  if (Math.abs(delta) < 0.01) return '0.0';
  return `${delta > 0 ? '+' : ''}${delta.toFixed(Math.abs(delta) >= 10 ? 0 : 1)}`;
}

/* ── page ───────────────────────────────────────────────── */

export default function DashboardPage() {
  const { selectedDate } = useDashboardDate();
  const dateKey = useMemo(() => format(selectedDate, 'yyyy-MM-dd'), [selectedDate]);

  /* data queries */
  const summaryQuery = useQuery({ queryKey: ['summary', dateKey], queryFn: () => fetchSummary(dateKey) });
  const hrvQuery = useQuery({ queryKey: ['hrv', dateKey], queryFn: () => fetchHrv(dateKey) });
  const sleepQuery = useQuery({ queryKey: ['sleep', dateKey], queryFn: () => fetchSleep(dateKey) });
  const spo2Query = useQuery({ queryKey: ['spo2', dateKey], queryFn: () => fetchSpo2(dateKey) });
  const temperatureQuery = useQuery({ queryKey: ['temperature', dateKey], queryFn: () => fetchTemperature(dateKey) });
  const neuropathyQuery = useQuery({ queryKey: ['neuropathy', dateKey], queryFn: () => fetchNeuropathy(dateKey) });

  /* trend queries (sparklines) */
  const sleepTrend = useQuery({ queryKey: ['trends', 'sleep', dateKey, 7], queryFn: () => fetchTrends('sleep', dateKey, 7) });
  const hrvTrend = useQuery({ queryKey: ['trends', 'hrv', dateKey, 7], queryFn: () => fetchTrends('hrv', dateKey, 7) });
  const hrTrend = useQuery({ queryKey: ['trends', 'heart_rate', dateKey, 7], queryFn: () => fetchTrends('heart_rate', dateKey, 7) });
  const spo2Trend = useQuery({ queryKey: ['trends', 'spo2', dateKey, 7], queryFn: () => fetchTrends('spo2', dateKey, 7) });
  const neuropathyTrend = useQuery({ queryKey: ['trends', 'neuropathy', dateKey, 7], queryFn: () => fetchTrends('neuropathy', dateKey, 7) });
  const stepsTrend = useQuery({ queryKey: ['trends', 'steps', dateKey, 7], queryFn: () => fetchTrends('steps', dateKey, 7) });
  const questionnaireQuery = useQuery({ queryKey: ['questionnaire', dateKey], queryFn: () => fetchQuestionnaireData(dateKey) });

  const isLoading = summaryQuery.isLoading || hrvQuery.isLoading || sleepQuery.isLoading ||
    spo2Query.isLoading || temperatureQuery.isLoading || neuropathyQuery.isLoading;

  const hasError = summaryQuery.isError || hrvQuery.isError || sleepQuery.isError ||
    spo2Query.isError || temperatureQuery.isError || neuropathyQuery.isError;

  /* extract data */
  const summary = summaryQuery.data ?? null;
  const hrvSummary = hrvQuery.data?.summary ?? null;
  const sleepSession = sleepQuery.data?.session ?? null;
  const sleepSummary = sleepQuery.data?.stageSummary ?? [];
  const spo2Data = spo2Query.data?.data ?? [];
  const temperatureData = temperatureQuery.data?.data ?? [];
  const neuropathyData = neuropathyQuery.data?.daily ?? null;
  const questionnaireEntries = (questionnaireQuery.data?.data ?? []) as QuestionnaireEntry[];

  /* derived values */
  const sleepScore = summary?.sleepScore ?? calculateSleepScore(sleepSession, sleepSummary);
  const restingHeartRate = summary?.restingHeartRate ?? null;
  const spo2Values = spo2Data.map((p: any) => coerceNumber(p.spo2_percentage)).filter((v: any): v is number => v != null);
  const spo2SummaryValue = coerceNumber(summary?.spo2Average);
  const spo2Average = spo2SummaryValue ?? (spo2Values.length ? spo2Values.reduce((s: number, v: number) => s + v, 0) / spo2Values.length : null);
  const totalSteps = summary?.totalSteps ?? null;
  const neuropathyPain = neuropathyData?.overall_pain ?? null;
  const avgHr = summary?.averageHeartRate ?? null;
  const temperature = coerceNumber(temperatureData[0]?.nightly_relative_temperature) ?? null;

  /* sleep timing */
  const sleepDurationMs = sleepSession?.duration != null ? normalizeSleepDurationToMs(sleepSession.duration) : null;
  const sleepDurationMin = sleepDurationMs != null ? Math.floor(sleepDurationMs / 60000) : null;
  const sleepH = sleepDurationMin != null ? Math.floor(sleepDurationMin / 60) : null;
  const sleepM = sleepDurationMin != null ? sleepDurationMin % 60 : null;
  const sleepLabel = sleepH != null && sleepM != null ? `${sleepH}h ${sleepM}m` : '--';
  const bedtime = sleepSession?.time ? new Date(sleepSession.time) : null;
  const wakeTime = bedtime && sleepDurationMs ? new Date(bedtime.getTime() + sleepDurationMs) : null;
  const bedtimeLabel = bedtime ? format(bedtime, 'HH:mm') : '--';
  const wakeTimeLabel = wakeTime ? format(wakeTime, 'HH:mm') : '--';

  /* afiyah balance */
  const afiyahBalance = calculateAfiyahBalance({
    sleepScore,
    hrv: hrvSummary?.rmssd_nightly ?? null,
    restingHr: restingHeartRate,
    steps: totalSteps,
    pain: neuropathyPain,
  });
  const abScore = afiyahBalance?.score ? Math.round(afiyahBalance.score) : null;
  const abColor = abScore != null && abScore >= 70 ? '#32D74B' : abScore != null && abScore >= 40 ? '#FFD60A' : '#FF453A';

  /* statuses */
  const sleepStatus: MetricStatus = sleepScore == null ? 'muted' : sleepScore > HEALTH_THRESHOLDS.SLEEP_SCORE_EXCELLENT ? 'good' : 'moderate';
  const hrvRecovery = calculateHrvRecoveryStatus(hrvSummary, HEALTH_THRESHOLDS.HRV_RECOVERY_THRESHOLD);
  const hrvStatus: MetricStatus = hrvSummary?.rmssd_nightly == null ? 'muted' : hrvRecovery.severity === 'good' ? 'good' : 'moderate';
  const hrStatus: MetricStatus = avgHr == null ? 'muted' : avgHr > HEALTH_THRESHOLDS.HEART_RATE_ELEVATED_THRESHOLD ? 'low' : 'good';
  const spo2Status: MetricStatus = spo2Average == null ? 'muted' : spo2Average < HEALTH_THRESHOLDS.SPO2_LOW_THRESHOLD ? 'low' : 'good';
  const painStatus: MetricStatus = neuropathyPain == null ? 'muted' : neuropathyPain > HEALTH_THRESHOLDS.NEUROPATHY_PAIN_HIGH ? 'low' : 'good';
  const stepsStatus: MetricStatus =
    totalSteps == null
      ? 'muted'
      : totalSteps >= HEALTH_THRESHOLDS.STEPS_ACTIVE_THRESHOLD
        ? 'good'
        : totalSteps < HEALTH_THRESHOLDS.STEPS_MINIMAL_THRESHOLD
          ? 'low'
          : 'moderate';

  /* sparkline values */
  const sparkSleep = extractValues(sleepTrend.data?.data ?? []);
  const sparkHrv = extractValues(hrvTrend.data?.data ?? []);
  const sparkHr = extractValues(hrTrend.data?.data ?? []);
  const sparkSpo2 = extractValues(spo2Trend.data?.data ?? []);
  const sparkPain = extractValues(neuropathyTrend.data?.data ?? []);
  const sparkSteps = extractValues(stepsTrend.data?.data ?? []);
  const latestQuestionnaire = questionnaireEntries[0] ?? null;

  const symptomSummary = useMemo(() => {
    if (!latestQuestionnaire) return null;

    const scoredItems = SYMPTOM_SCORE_FIELDS.reduce<SymptomScoreItem[]>((acc, field) => {
      const raw = latestQuestionnaire.answers?.[field.key];
      const score = parseSymptomScore(raw);
      if (score == null) return acc;
      acc.push({ key: field.key, label: field.label, score });
      return acc;
    }, []);

    const average =
      scoredItems.length > 0
        ? scoredItems.reduce((sum, item) => sum + item.score, 0) / scoredItems.length
        : null;

    const topSymptoms = [...scoredItems].sort((a, b) => b.score - a.score).slice(0, 3);

    return {
      average,
      topSymptoms,
      feelingComparison: latestQuestionnaire.answers?.feeling_comparison ?? null,
      checkInTime: formatTimeLabel(latestQuestionnaire.time),
      count: scoredItems.length,
    };
  }, [latestQuestionnaire]);

  const symptomSeverity = useMemo(() => {
    const value = symptomSummary?.average;
    if (value == null) return null;
    if (value >= 7) {
      return {
        label: 'High',
        className: 'border-rose-400/30 bg-rose-500/10 text-rose-300',
      };
    }
    if (value >= 4) {
      return {
        label: 'Moderate',
        className: 'border-amber-400/30 bg-amber-500/10 text-amber-300',
      };
    }
    return {
      label: 'Low',
      className: 'border-emerald-400/30 bg-emerald-500/10 text-emerald-300',
    };
  }, [symptomSummary?.average]);

  const sensationSummary = useMemo(() => {
    if (!neuropathyData) return null;

    const items = SENSATION_SCORE_FIELDS.reduce<SensationScoreItem[]>((acc, field) => {
      const raw = (neuropathyData as Record<string, unknown>)[field.key];
      const score = parseSymptomScore(raw);
      if (score == null) return acc;
      acc.push({ key: field.key, label: field.label, score });
      return acc;
    }, []);

    if (!items.length) return null;
    const average = items.reduce((sum, item) => sum + item.score, 0) / items.length;
    const top = [...items].sort((a, b) => b.score - a.score).slice(0, 3);

    return { average, top };
  }, [neuropathyData]);

  const sensationSeverity = useMemo(() => {
    const value = sensationSummary?.average;
    if (value == null) return null;
    if (value >= 7) {
      return {
        label: 'High',
        className: 'border-rose-400/30 bg-rose-500/10 text-rose-300',
      };
    }
    if (value >= 4) {
      return {
        label: 'Moderate',
        className: 'border-amber-400/30 bg-amber-500/10 text-amber-300',
      };
    }
    return {
      label: 'Low',
      className: 'border-emerald-400/30 bg-emerald-500/10 text-emerald-300',
    };
  }, [sensationSummary?.average]);

  const afiyahInsights = useMemo(() => {
    const out: string[] = [];

    if (abScore != null && abScore < 40) {
      out.push('Today looks a bit strained. Keeping plans light could help you feel steadier.');
    } else if (abScore != null && abScore < 60) {
      out.push('You are in a recovery lane today. Gentle pacing may feel best.');
    } else if (abScore != null) {
      out.push('Balance looks supportive today. Keep the rhythm steady and avoid overreaching.');
    }

    if ((symptomSummary?.average ?? 0) >= 7) {
      out.push('Symptoms are loud right now. Short blocks, longer rests.');
    } else if ((symptomSummary?.average ?? 0) >= 4) {
      out.push('Symptoms are present but manageable. Keep intensity low and consistent.');
    }

    if (stepsStatus !== 'good') {
      out.push('Movement is still building. A few small walks can be enough for today.');
    }

    if (out.length === 0) {
      out.push('Signals look relatively steady today. Keep your routine gentle and consistent.');
    }

    return out.slice(0, 3);
  }, [abScore, symptomSummary?.average, stepsStatus]);

  /* ── loading skeleton ─────────────────────────────────── */

  if (isLoading) {
    return (
      <div className="flex h-[calc(100vh-7rem)] min-h-0 flex-col gap-3 overflow-hidden">
        <PageDateHeader title="Dashboard" />
        <div className="min-h-0 flex-1 pr-1">
          <div className="flex flex-col gap-3">
            <Card className="animate-pulse px-4 py-3">
              <div className="flex items-center justify-between">
                <div className="h-3 w-28 rounded bg-slate-800/60" />
                <div className="h-5 w-16 rounded bg-slate-800/60" />
              </div>
              <div className="mt-3 h-1 rounded-full bg-slate-800/40" />
            </Card>
          </div>
        </div>
      </div>
    );
  }

  /* ── error state ──────────────────────────────────────── */

  if (hasError) {
    return (
      <div className="flex h-[calc(100vh-7rem)] min-h-0 flex-col gap-3 overflow-hidden">
        <PageDateHeader title="Dashboard" />
        <div className="flex min-h-0 flex-1 items-center justify-center">
          <div className="max-w-md p-8 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-rose-500/20 bg-rose-500/10">
              <AlertTriangle className="h-6 w-6 text-rose-400" />
            </div>
            <h2 className="mb-2 text-lg font-semibold text-slate-100">Data Unavailable</h2>
            <p className="mb-6 text-sm leading-relaxed text-slate-400">
              There was an issue loading your health data. Please try again later.
            </p>
            <button
              className="rounded-lg border border-white/10 bg-white/10 px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-white/[0.14]"
              onClick={() => window.location.reload()}
            >
              Refresh Data
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* ── main render ──────────────────────────────────────── */

  return (
    <div className="flex h-[calc(100vh-7rem)] min-h-0 flex-col gap-3 overflow-hidden">
      <PageDateHeader title="Dashboard" />
      <div className="min-h-0 flex-1 pr-1">
        <div className="flex flex-col gap-3">
      {/* Aviya Balance bar */}
          <Card className="relative overflow-hidden px-4 py-3">
            <span
              className="pointer-events-none absolute left-4 right-4 top-0 h-[2px] rounded-full opacity-60"
              style={{ background: 'linear-gradient(90deg, #FF9F0A 0%, transparent 50%)' }}
            />
            <div className="relative z-10">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Aviya Balance</p>
                  <span className="text-xs text-slate-400">{afiyahBalance?.status || 'Not calculated'}</span>
                </div>
                <div className="flex items-baseline gap-1">
                  <span className="text-lg font-bold tabular-nums text-slate-100">{abScore ?? '--'}</span>
                  <span className="text-[10px] text-slate-500">/100</span>
                </div>
              </div>
              <div className="mt-3 h-1 overflow-hidden rounded-full bg-white/[0.06]">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${abScore ?? 0}%`, backgroundColor: abColor }}
                />
              </div>
            </div>
          </Card>

          <div className="grid min-h-0 grid-cols-1 items-start gap-3 xl:grid-cols-[1.2fr_1fr]">
            <Card className="relative flex min-h-0 flex-col overflow-hidden border-white/[0.08] bg-[linear-gradient(165deg,rgba(148,163,184,0.08)_0%,rgba(30,41,59,0.58)_44%,rgba(2,6,23,0.90)_100%)] shadow-[0_16px_38px_-24px_rgba(0,0,0,0.65)]">
              <div className="border-b border-white/[0.08] px-4 py-3">
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400/80">Recovery & Load</p>
                <p className="mt-1 text-[12px] text-slate-300/70">Sleep quality, activity load, and symptom pressure</p>
              </div>
              <div className="grid grid-cols-3 gap-2 px-4 py-3">
                <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2">
                  <p className="text-[10px] text-slate-400/80">Steps</p>
                  <p className="mt-1 text-[18px] font-semibold tabular-nums text-slate-100">
                    {totalSteps != null ? totalSteps.toLocaleString() : '--'}
                  </p>
                </div>
                <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2">
                  <p className="text-[10px] text-slate-400/80">Symptoms</p>
                  <p className="mt-1 text-[18px] font-semibold tabular-nums text-slate-100">
                    {symptomSummary?.average != null ? symptomSummary.average.toFixed(1) : '--'}
                  </p>
                </div>
                <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2">
                  <p className="text-[10px] text-slate-400/80">Sensation</p>
                  <p className="mt-1 text-[18px] font-semibold tabular-nums text-slate-100">
                    {sensationSummary?.average != null ? sensationSummary.average.toFixed(1) : '--'}
                  </p>
                </div>
              </div>
              <div className="min-h-0 flex-1 px-4 pb-3">
                <div className="rounded-xl border border-white/[0.08] bg-white/[0.025] px-3 py-2.5">
                  <p className="text-[10px] uppercase tracking-[0.12em] text-slate-400/70">Sleep Window</p>
                  <p className="mt-1 text-[13px] font-medium text-slate-200/90">{bedtimeLabel} to {wakeTimeLabel} · {sleepLabel}</p>
                </div>
                <div className="mt-2.5 rounded-xl border border-white/[0.08] bg-white/[0.025] px-3 py-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.12em] text-slate-400/70">Symptom Notes</p>
                      <p className="mt-1 text-[13px] font-medium text-slate-200/90">
                        {questionnaireQuery.isLoading
                          ? 'Loading check-in...'
                          : symptomSummary?.average != null
                            ? `${symptomSummary.average.toFixed(1)}/10 burden`
                            : 'No scored check-in'}
                      </p>
                    </div>
                    {symptomSeverity && (
                      <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${symptomSeverity.className}`}>
                        {symptomSeverity.label}
                      </span>
                    )}
                  </div>

                  {symptomSummary?.topSymptoms && symptomSummary.topSymptoms.length > 0 && (
                    <div className="mt-2 space-y-1.5">
                      {symptomSummary.topSymptoms.slice(0, 2).map((item) => (
                        <div key={item.key} className="flex items-center gap-2">
                          <span className="w-[84px] shrink-0 truncate text-[10px] text-slate-400/80">{item.label}</span>
                          <span className="h-1.5 flex-1 rounded-full bg-white/[0.1]">
                            <span
                              className="block h-1.5 rounded-full"
                              style={{
                                width: `${Math.max((item.score / 10) * 100, 3)}%`,
                                backgroundImage: 'linear-gradient(90deg,rgba(125,211,252,0.9),rgba(165,180,252,0.9))',
                              }}
                            />
                          </span>
                          <span className="w-8 text-right text-[10px] tabular-nums text-slate-300/90">
                            {item.score.toFixed(0)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {symptomSummary?.feelingComparison && (
                    <div className="mt-2 space-y-1">
                      <p className="text-[11px] text-slate-300/75">
                        Trend: {symptomSummary.feelingComparison}
                        {symptomSummary.checkInTime ? ` · ${symptomSummary.checkInTime}` : ''}
                      </p>
                    </div>
                  )}
                </div>
                <div className="mt-2.5 rounded-xl border border-white/[0.08] bg-white/[0.025] px-3 py-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.12em] text-slate-400/70">Sensation Report</p>
                      <p className="mt-1 text-[13px] font-medium text-slate-200/90">
                        {sensationSummary?.average != null ? `${sensationSummary.average.toFixed(1)}/10 load` : 'No sensation scores'}
                      </p>
                    </div>
                    {sensationSeverity && (
                      <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${sensationSeverity.className}`}>
                        {sensationSeverity.label}
                      </span>
                    )}
                  </div>

                  {sensationSummary?.top && sensationSummary.top.length > 0 && (
                    <div className="mt-2 space-y-1.5">
                      {sensationSummary.top.slice(0, 2).map((item) => (
                        <div key={item.key} className="flex items-center gap-2">
                          <span className="w-[68px] shrink-0 truncate text-[10px] text-slate-400/80">{item.label}</span>
                          <span className="h-1.5 flex-1 rounded-full bg-white/[0.1]">
                            <span
                              className="block h-1.5 rounded-full"
                              style={{
                                width: `${Math.max((item.score / 10) * 100, 3)}%`,
                                backgroundImage: 'linear-gradient(90deg,rgba(251,113,133,0.88),rgba(244,114,182,0.88))',
                              }}
                            />
                          </span>
                          <span className="w-8 text-right text-[10px] tabular-nums text-slate-300/90">
                            {item.score.toFixed(0)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </Card>

            <div className="grid min-h-0 gap-3">
              <Card className="relative overflow-hidden border-white/[0.08] bg-[linear-gradient(165deg,rgba(148,163,184,0.08)_0%,rgba(30,41,59,0.58)_44%,rgba(2,6,23,0.90)_100%)] shadow-[0_16px_38px_-24px_rgba(0,0,0,0.65)]">
                <div className="border-b border-white/[0.08] px-4 py-3">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400/80">System Signals</p>
                  <p className="mt-1 text-[12px] text-slate-300/70">Cardiovascular, oxygen, and body load overview</p>
                </div>
                <div className="grid grid-cols-2 gap-2.5 px-4 py-3">
                  <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2">
                    <p className="text-[10px] text-slate-400/80">Average HR</p>
                    <p className="mt-1 text-[18px] font-semibold tabular-nums text-slate-100">
                      {avgHr != null ? Math.round(avgHr) : '--'}
                      <span className="ml-1 text-[11px] font-normal text-slate-400/80">bpm</span>
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2">
                    <p className="text-[10px] text-slate-400/80">HRV</p>
                    <p className="mt-1 text-[18px] font-semibold tabular-nums text-slate-100">
                      {hrvSummary?.rmssd_nightly != null ? Math.round(hrvSummary.rmssd_nightly) : '--'}
                      <span className="ml-1 text-[11px] font-normal text-slate-400/80">ms</span>
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2">
                    <p className="text-[10px] text-slate-400/80">SpO₂</p>
                    <p className="mt-1 text-[18px] font-semibold tabular-nums text-slate-100">
                      {spo2Average != null ? spo2Average.toFixed(1) : '--'}
                      <span className="ml-1 text-[11px] font-normal text-slate-400/80">%</span>
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2">
                    <p className="text-[10px] text-slate-400/80">Temperature</p>
                    <p className="mt-1 text-[18px] font-semibold tabular-nums text-slate-100">
                      {temperature != null ? `${temperature > 0 ? '+' : ''}${temperature.toFixed(2)}` : '--'}
                      <span className="ml-1 text-[11px] font-normal text-slate-400/80">°C</span>
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-between border-t border-white/[0.06] px-4 py-2.5">
                  <p className="text-[10px] uppercase tracking-[0.12em] text-slate-400/75">Pulse Trend</p>
                  <div className="flex items-center gap-2">
                    <Sparkline values={sparkHr} color="#FF453A" />
                    <span className="text-[10px] font-semibold tabular-nums text-slate-400/80">{getTrendDelta(sparkHr) ?? '--'}</span>
                  </div>
                </div>
              </Card>
              <InsightsPanel compact title="Afiyah Insights" fallback={afiyahInsights} />
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
