'use client';

import { useMemo } from 'react';
import { format, subDays } from 'date-fns';
import { useQuery, useQueries } from '@tanstack/react-query';

import {
  fetchSummaryFull,
  fetchSummary,
  fetchHrv,
  fetchSleep,
  fetchSpo2,
  fetchTemperature,
  fetchTrends,
  fetchTreatments,
} from '@/lib/health-data';
import {
  calculateSleepScore,
  calculateHrvRecoveryStatus,
  normalizeSleepDurationToMs,
} from '@/lib/health-calculations';
import { calculateAfiyahBalance } from '@/lib/health-calculations';
import { HEALTH_THRESHOLDS } from '@/lib/constants';
import { coerceNumber, formatMinutes } from '@/lib/utils';
import type { TrendPoint, NeuropathyDailySummary, DailySummary } from '@/lib/types';
import type { MetricStatus } from '@/types/metrics';


const TREND_METRICS = ['sleep', 'hrv', 'heart_rate', 'spo2', 'neuropathy', 'steps', 'temperature'] as const;

export function useOverviewData(selectedDate: Date) {
  const dateKey = useMemo(() => format(selectedDate, 'yyyy-MM-dd'), [selectedDate]);
  const prevDateKey = useMemo(() => format(subDays(selectedDate, 1), 'yyyy-MM-dd'), [selectedDate]);

  // ── Primary data queries ──
  const summaryFullQuery = useQuery({
    queryKey: ['summary-full', dateKey],
    queryFn: () => fetchSummaryFull(dateKey),
  });
  const hrvQuery = useQuery({ queryKey: ['hrv', dateKey], queryFn: () => fetchHrv(dateKey) });
  const sleepQuery = useQuery({ queryKey: ['sleep', dateKey], queryFn: () => fetchSleep(dateKey) });
  const spo2Query = useQuery({ queryKey: ['spo2', dateKey], queryFn: () => fetchSpo2(dateKey) });
  const temperatureQuery = useQuery({ queryKey: ['temperature', dateKey], queryFn: () => fetchTemperature(dateKey) });
  const treatmentsQuery = useQuery({ queryKey: ['treatments', dateKey], queryFn: () => fetchTreatments(dateKey) });

  // Previous day summary (for InsightsPanel day-over-day comparison)
  const prevSummaryQuery = useQuery({
    queryKey: ['summary', prevDateKey],
    queryFn: () => fetchSummary(prevDateKey),
    enabled: summaryFullQuery.data != null,
  });

  // ── Sparkline / trend queries ──
  const trendQueries = useQueries({
    queries: TREND_METRICS.map(metric => ({
      queryKey: ['trends', metric, dateKey, 7],
      queryFn: () => fetchTrends(metric, dateKey, 7),
    })),
  });

  // ── Derived values ──
  const summary = summaryFullQuery.data?.summary ?? null;
  const neuropathyData = summaryFullQuery.data?.neuropathy?.daily ?? null;
  const neuropathyZones = summaryFullQuery.data?.neuropathy?.zones ?? [];
  const hrvSummary = hrvQuery.data?.summary ?? null;
  const sleepSession = sleepQuery.data?.session ?? null;
  const sleepSummary = sleepQuery.data?.stageSummary ?? [];
  const spo2Data = spo2Query.data?.data ?? [];
  const temperatureData = temperatureQuery.data?.data ?? [];
  const treatments = treatmentsQuery.data?.data ?? [];
  const previousSummary = prevSummaryQuery.data ?? null;

  const sleepScore = summary?.sleepScore ?? calculateSleepScore(sleepSession, sleepSummary);
  const restingHeartRate = summary?.restingHeartRate ?? null;
  const totalSteps = summary?.totalSteps ?? null;
  const avgHr = summary?.averageHeartRate ?? null;
  const neuropathyPain = neuropathyData?.overall_pain ?? null;
  const activeMinutes = summary?.activeMinutes ?? null;

  const spo2Average = useMemo(() => {
    const summaryVal = coerceNumber(summary?.spo2Average);
    if (summaryVal != null) return summaryVal;
    const values = spo2Data.map(p => coerceNumber(p.spo2_percentage)).filter((v): v is number => v != null);
    return values.length ? values.reduce((s, v) => s + v, 0) / values.length : null;
  }, [summary?.spo2Average, spo2Data]);

  const temperature = coerceNumber(temperatureData[0]?.nightly_relative_temperature) ?? null;

  // ── Afiyah Balance ──
  const afiyahBalance = useMemo(() => calculateAfiyahBalance({
    sleepScore,
    hrv: hrvSummary?.rmssd_nightly ?? null,
    restingHr: restingHeartRate,
    steps: totalSteps,
    pain: neuropathyPain,
  }), [sleepScore, hrvSummary?.rmssd_nightly, restingHeartRate, totalSteps, neuropathyPain]);

  // ── Statuses ──
  const sleepStatus: MetricStatus = sleepScore == null ? 'muted' : sleepScore > HEALTH_THRESHOLDS.SLEEP_SCORE_EXCELLENT ? 'good' : 'moderate';
  const hrvRecovery = calculateHrvRecoveryStatus(hrvSummary, HEALTH_THRESHOLDS.HRV_RECOVERY_THRESHOLD);
  const hrvStatus: MetricStatus = hrvSummary?.rmssd_nightly == null ? 'muted' : hrvRecovery.severity === 'good' ? 'good' : 'moderate';
  const hrStatus: MetricStatus = avgHr == null ? 'muted' : avgHr > HEALTH_THRESHOLDS.HEART_RATE_ELEVATED_THRESHOLD ? 'low' : 'good';
  const spo2Status: MetricStatus = spo2Average == null ? 'muted' : spo2Average < HEALTH_THRESHOLDS.SPO2_LOW_THRESHOLD ? 'low' : 'good';
  const painStatus: MetricStatus = neuropathyPain == null ? 'muted' : neuropathyPain > HEALTH_THRESHOLDS.NEUROPATHY_PAIN_HIGH ? 'low' : 'good';

  // ── Subtitles ──
  const sleepSubtitle = sleepSession?.minutes_Asleep
    ? `${Math.floor(sleepSession.minutes_Asleep / 60)}h ${sleepSession.minutes_Asleep % 60}m asleep`
    : undefined;
  const hrvSubtitle = hrvRecovery.status || undefined;
  const hrSubtitle = restingHeartRate ? `Resting ${Math.round(restingHeartRate)}` : undefined;
  const spo2Subtitle = 'Overnight avg';
  const painSubtitle = neuropathyData?.max_intensity != null ? `Peak ${neuropathyData.max_intensity.toFixed(1)}` : undefined;

  // ── Sleep stage breakdown ──
  const sleepStageItems = useMemo(() => {
    const deepMinutes = sleepSummary.find(s => s.stage === 'deep')?.total_minutes ?? 0;
    const remMinutes = sleepSummary.find(s => s.stage === 'rem')?.total_minutes ?? 0;
    const lightMinutes = sleepSummary.find(s => s.stage === 'light')?.total_minutes ?? 0;
    const wakeMinutes = sleepSummary.find(s => s.stage === 'wake')?.total_minutes ?? 0;

    const sleepStart = sleepSession?.time ? new Date(sleepSession.time) : null;
    const sleepEnd = sleepStart && sleepSession && Number.isFinite(sleepSession.duration)
      ? new Date(sleepStart.getTime() + normalizeSleepDurationToMs(sleepSession.duration))
      : null;

    return {
      stages: [
        { label: 'Deep', minutes: deepMinutes, value: formatMinutes(deepMinutes), color: '#818cf8' },
        { label: 'REM', minutes: remMinutes, value: formatMinutes(remMinutes), color: '#a78bfa' },
        { label: 'Light', minutes: lightMinutes, value: formatMinutes(lightMinutes), color: '#c4b5fd' },
        { label: 'Wake', minutes: wakeMinutes, value: formatMinutes(wakeMinutes), color: '#94a3b8' },
      ],
      fellAsleep: sleepStart ? format(sleepStart, 'HH:mm') : '--:--',
      wokeUp: sleepEnd ? format(sleepEnd, 'HH:mm') : '--:--',
      efficiency: sleepSession?.efficiency_percent ?? null,
      totalMinutes: deepMinutes + remMinutes + lightMinutes,
    };
  }, [sleepSummary, sleepSession]);

  // ── Sparklines (memoized to prevent referential inequality) ──
  const sparklines = useMemo(() => {
    const result: Record<string, TrendPoint[]> = {};
    TREND_METRICS.forEach((metric, i) => {
      result[metric] = trendQueries[i]?.data?.data ?? [];
    });
    return result;
  }, [trendQueries.map(q => q.data).join(',')]);

  // ── Metric cards array ──
  const metricCards = useMemo(() => [
    { label: 'Sleep', value: sleepScore != null ? Math.round(sleepScore) : '--', unit: '%', subtitle: sleepSubtitle, metricKey: 'sleep' as const, status: sleepStatus, sparklineData: sparklines.sleep ?? [] },
    { label: 'HRV', value: hrvSummary?.rmssd_nightly ? Math.round(hrvSummary.rmssd_nightly) : '--', unit: 'ms', subtitle: hrvSubtitle, metricKey: 'hrv' as const, status: hrvStatus, sparklineData: sparklines.hrv ?? [] },
    { label: 'Avg HR', value: avgHr ? Math.round(avgHr) : '--', unit: 'bpm', subtitle: hrSubtitle, metricKey: 'heart_rate' as const, status: hrStatus, sparklineData: sparklines.heart_rate ?? [] },
    { label: 'SpO2', value: spo2Average?.toFixed(1) ?? '--', unit: '%', subtitle: spo2Subtitle, metricKey: 'spo2' as const, status: spo2Status, sparklineData: sparklines.spo2 ?? [] },
    { label: 'Pain', value: neuropathyPain != null ? Math.round(neuropathyPain) : '--', unit: '/10', subtitle: painSubtitle, metricKey: 'pain' as const, status: painStatus, sparklineData: sparklines.neuropathy ?? [] },
  ], [sleepScore, sleepSubtitle, sleepStatus, sparklines, hrvSummary?.rmssd_nightly, hrvSubtitle, hrvStatus, avgHr, hrSubtitle, hrStatus, spo2Average, spo2Status, neuropathyPain, painSubtitle, painStatus]);

  // ── Loading state ──
  const isLoading = summaryFullQuery.isLoading && hrvQuery.isLoading && sleepQuery.isLoading;

  return {
    dateKey,
    isLoading,

    // Raw data
    summary,
    neuropathyData,
    neuropathyZones,
    hrvSummary,
    sleepSession,
    sleepSummary,
    treatments,
    previousSummary,

    // Derived values
    sleepScore,
    restingHeartRate,
    totalSteps,
    avgHr,
    spo2Average,
    temperature,
    neuropathyPain,
    activeMinutes,
    afiyahBalance,

    // Display data
    metricCards,
    sleepStageItems,

    // Sparklines for WeeklyTrends
    sparklines,

    // InsightsPanel props
    insightsProps: {
      summary,
      selectedDate,
      spo2Average,
      totalSteps,
      temperature,
      neuropathy: neuropathyData,
      previousSummary,
    },
  };
}
