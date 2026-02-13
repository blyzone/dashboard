import { addDays, format, parseISO } from 'date-fns';
import type { DailySummary, NeuropathyDailySummary, TrendPoint } from './types';

export type AdaptiveStepsSignal = {
  label: string;
  value: string;
  impact: 'up' | 'down' | 'neutral';
};

export type AdaptiveStepsPlan = {
  baselineSteps: number;
  minSteps: number;
  capSteps: number;
  readiness: number; // 0..1
  recommendedPacePerHour: number | null;
  signals: AdaptiveStepsSignal[];
};

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function clamp01(value: number) {
  return clamp(value, 0, 1);
}

function roundToNearest(value: number, nearest: number) {
  if (!Number.isFinite(value) || !Number.isFinite(nearest) || nearest <= 0) return value;
  return Math.round(value / nearest) * nearest;
}

function median(values: number[]) {
  const sorted = values
    .filter((v) => typeof v === 'number' && Number.isFinite(v))
    .slice()
    .sort((a, b) => a - b);
  if (!sorted.length) return null;
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1]! + sorted[mid]!) / 2 : sorted[mid]!;
}

function quantile(values: number[], q: number) {
  const sorted = values
    .filter((v) => typeof v === 'number' && Number.isFinite(v))
    .slice()
    .sort((a, b) => a - b);
  if (!sorted.length) return null;
  const qq = clamp(q, 0, 1);
  if (sorted.length === 1) return sorted[0]!;
  const idx = (sorted.length - 1) * qq;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo]!;
  const weight = idx - lo;
  return sorted[lo]! * (1 - weight) + sorted[hi]! * weight;
}

function pearsonCorrelation(xs: number[], ys: number[]) {
  const n = Math.min(xs.length, ys.length);
  if (n < 3) return null;
  let sumX = 0;
  let sumY = 0;
  let sumXX = 0;
  let sumYY = 0;
  let sumXY = 0;

  for (let i = 0; i < n; i += 1) {
    const x = xs[i]!;
    const y = ys[i]!;
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    sumX += x;
    sumY += y;
    sumXX += x * x;
    sumYY += y * y;
    sumXY += x * y;
  }

  const cov = sumXY - (sumX * sumY) / n;
  const varX = sumXX - (sumX * sumX) / n;
  const varY = sumYY - (sumY * sumY) / n;
  if (!(varX > 0) || !(varY > 0)) return null;
  const corr = cov / Math.sqrt(varX * varY);
  return Number.isFinite(corr) ? clamp(corr, -1, 1) : null;
}

function formatMaybeNumber(value: number | null | undefined, digits = 0) {
  if (value == null || !Number.isFinite(value)) return '--';
  return digits > 0 ? value.toFixed(digits) : Math.round(value).toString();
}

function severityFromText(value: string | null | undefined): number | null {
  if (!value) return null;
  const v = value.toLowerCase();
  if (v.includes('severe') || v.includes('high') || v.includes('extreme')) return 0.85;
  if (v.includes('moderate') || v.includes('medium')) return 0.65;
  if (v.includes('mild') || v.includes('low')) return 0.45;
  if (v === 'yes' || v.includes('yes')) return 0.7;
  if (v === 'no' || v.includes('no')) return 0.3;
  return null;
}

function notePenalty(notes: string | null | undefined) {
  if (!notes) return 0;
  const v = notes.toLowerCase();
  const negative = ['flare', 'flaring', 'crash', 'pem', 'worse', 'bad', 'awful', 'burning', 'pins', 'needles'];
  const positive = ['better', 'good', 'great', 'improving', 'ok', 'okay'];
  if (negative.some((k) => v.includes(k))) return 0.1;
  if (positive.some((k) => v.includes(k))) return -0.05;
  return 0;
}

function computeLearnedCapFromHistory(args: {
  stepTrend: TrendPoint[];
  neuropathyTrend: TrendPoint[];
}) {
  const stepsByDate = new Map<string, number>();
  for (const p of args.stepTrend ?? []) {
    const v = Number(p.value);
    if (!p.date || !Number.isFinite(v) || v <= 0) continue;
    stepsByDate.set(p.date, v);
  }

  const neuropathyByDate = new Map<string, number>();
  for (const p of args.neuropathyTrend ?? []) {
    const v = Number(p.value);
    if (!p.date || !Number.isFinite(v) || v < 0) continue;
    neuropathyByDate.set(p.date, v);
  }

  const pairs: Array<{ steps: number; nextDayNeuropathy: number }> = [];
  for (const [dateKey, steps] of stepsByDate.entries()) {
    let nextDate: string;
    try {
      nextDate = format(addDays(parseISO(dateKey), 1), 'yyyy-MM-dd');
    } catch {
      continue;
    }
    const nextNeuropathy = neuropathyByDate.get(nextDate);
    if (nextNeuropathy == null) continue;
    pairs.push({ steps, nextDayNeuropathy: nextNeuropathy });
  }

  if (pairs.length < 10) return null;

  const steps = pairs.map((p) => p.steps);
  const symptoms = pairs.map((p) => p.nextDayNeuropathy);

  const symptomMedian = median(symptoms);
  const symptomP75 = quantile(symptoms, 0.75);
  if (symptomMedian == null || symptomP75 == null) return null;

  const goodSteps = pairs
    .filter((p) => p.nextDayNeuropathy <= symptomMedian)
    .map((p) => p.steps);
  if (goodSteps.length < 6) return null;

  let learnedCap = quantile(goodSteps, 0.8);
  if (learnedCap == null) return null;

  const badSteps = pairs
    .filter((p) => p.nextDayNeuropathy >= symptomP75)
    .map((p) => p.steps);
  if (badSteps.length >= 6) {
    const badLow = quantile(badSteps, 0.3);
    if (badLow != null && badLow < learnedCap * 0.92) {
      learnedCap = (learnedCap + badLow) / 2;
    }
  }

  const corr = pearsonCorrelation(steps, symptoms);
  if (corr != null && corr > 0.2) {
    const penalty = 0.15 * clamp01((corr - 0.2) / 0.5);
    learnedCap *= 1 - penalty;
  }
  if (corr != null && corr < -0.25) {
    const bonus = 0.06 * clamp01((-corr - 0.25) / 0.5);
    learnedCap *= 1 + bonus;
  }

  learnedCap = roundToNearest(learnedCap, 250);
  learnedCap = clamp(learnedCap, 2500, 16000);

  return {
    learnedCapSteps: learnedCap,
    correlation: corr,
    sampleSize: pairs.length,
  };
}

export function computeAdaptiveStepsPlan(args: {
  summary: DailySummary | null;
  neuropathyDaily: NeuropathyDailySummary | null;
  stepTrend: TrendPoint[];
  neuropathyTrend?: TrendPoint[];
  currentTotalSteps?: number | null;
  dateKey?: string;
  now?: Date;
}): AdaptiveStepsPlan | null {
  const stepValues = (args.stepTrend ?? [])
    .map((p) => Number(p.value))
    .filter((v) => Number.isFinite(v) && v > 0);

  const baselineRaw = median(stepValues);
  const baselineSteps = Math.max(1500, roundToNearest(baselineRaw ?? 8000, 250));

  const sleepScore = args.summary?.sleepScore ?? null;
  const sleepQuality = sleepScore == null ? 0.6 : clamp01(sleepScore / 100);

  const daily = args.neuropathyDaily;
  const intensity =
    daily?.avg_intensity ??
    daily?.overall_pain ??
    (daily?.max_intensity != null ? Math.min(10, daily.max_intensity) : null);
  let symptomSeverity = intensity == null ? 0.35 : clamp01(intensity / 10);

  if (daily?.max_intensity != null && daily.max_intensity >= 7) symptomSeverity = Math.max(symptomSeverity, 0.75);
  if (daily?.region_count != null && daily.region_count >= 4) symptomSeverity = Math.max(symptomSeverity, 0.65);

  const pemSeverity = severityFromText(daily?.energy_pem);
  const dizzySeverity = severityFromText(daily?.pots_dizziness);
  symptomSeverity = clamp01(
    Math.max(symptomSeverity, pemSeverity ?? 0, dizzySeverity ?? 0) + notePenalty(daily?.notes),
  );

  // Readiness is intentionally simple and explainable:
  // Sleep pushes up; symptom severity pushes down.
  let readiness = clamp01(0.62 * sleepQuality + 0.38 * (1 - symptomSeverity));

  const signals: AdaptiveStepsSignal[] = [
    {
      label: 'Sleep score',
      value: sleepScore == null ? 'No data' : `${Math.round(sleepScore)}`,
      impact: sleepScore == null ? 'neutral' : sleepScore >= 70 ? 'up' : 'down',
    },
    {
      label: 'Sensation load',
      value: intensity == null ? 'No report' : `${formatMaybeNumber(intensity, 1)}/10`,
      impact: intensity == null ? 'neutral' : intensity >= 6 ? 'down' : intensity <= 3 ? 'up' : 'neutral',
    },
  ];

  const learned = args.neuropathyTrend && args.neuropathyTrend.length
    ? computeLearnedCapFromHistory({ stepTrend: args.stepTrend, neuropathyTrend: args.neuropathyTrend })
    : null;
  if (learned?.learnedCapSteps != null) {
    signals.push({
      label: 'Learned cap',
      value: `${Math.round(learned.learnedCapSteps).toLocaleString('en-US')} (n=${learned.sampleSize})`,
      impact: 'neutral',
    });
    if (learned.correlation != null) {
      signals.push({
        label: 'Steps vs next-day',
        value: `${learned.correlation.toFixed(2)} corr`,
        impact: learned.correlation >= 0.2 ? 'down' : learned.correlation <= -0.25 ? 'up' : 'neutral',
      });
    }
  }

  if (daily?.energy_pem) {
    signals.push({
      label: 'PEM / energy',
      value: daily.energy_pem,
      impact: (pemSeverity ?? 0.5) >= 0.65 ? 'down' : (pemSeverity ?? 0.5) <= 0.45 ? 'up' : 'neutral',
    });
  }
  if (daily?.pots_dizziness) {
    signals.push({
      label: 'Dizziness',
      value: daily.pots_dizziness,
      impact: (dizzySeverity ?? 0.5) >= 0.65 ? 'down' : (dizzySeverity ?? 0.5) <= 0.45 ? 'up' : 'neutral',
    });
  }
  if (daily?.notes) {
    signals.push({
      label: 'Notes',
      value: daily.notes.length > 48 ? `${daily.notes.slice(0, 48)}…` : daily.notes,
      impact: notePenalty(daily.notes) > 0 ? 'down' : notePenalty(daily.notes) < 0 ? 'up' : 'neutral',
    });
  }

  // Green zone (min..cap). Guardrails keep it stable and non-spiky.
  const capMultiplier = 0.75 + readiness * 0.45; // 0.75..1.20
  const minMultiplier = 0.18 + readiness * 0.22; // 0.18..0.40

  let capSteps = roundToNearest(baselineSteps * capMultiplier, 250);
  capSteps = clamp(capSteps, 2500, Math.min(16000, Math.round(baselineSteps * 1.35)));

  let minSteps = roundToNearest(baselineSteps * minMultiplier, 250);
  minSteps = clamp(minSteps, 1000, Math.min(6000, Math.round(capSteps * 0.65)));
  if (minSteps >= capSteps) minSteps = Math.max(0, capSteps - 250);

  if (learned?.learnedCapSteps != null) {
    // Blend heuristic cap with learned cap so it can move both up and down, but not jump abruptly.
    const blended = 0.65 * capSteps + 0.35 * learned.learnedCapSteps;
    capSteps = roundToNearest(blended, 250);
    capSteps = clamp(capSteps, 2500, Math.min(16000, Math.round(baselineSteps * 1.35)));
    minSteps = clamp(minSteps, 1000, Math.min(6000, Math.round(capSteps * 0.65)));
    if (minSteps >= capSteps) minSteps = Math.max(0, capSteps - 250);

    if (learned.correlation != null && learned.correlation >= 0.25) {
      // If higher steps reliably precede worse symptoms, slightly damp readiness.
      readiness = clamp01(readiness - 0.03);
    }
  }

  // Pace: for "today", use remaining hours in an 8am-8pm window; otherwise use a generic 12h window.
  const now = args.now ?? new Date();
  const todayKey = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
  const isToday = args.dateKey ? args.dateKey === todayKey : false;

  const activeStartHour = 8;
  const activeEndHourExclusive = 20;
  const currentHour = now.getHours() + now.getMinutes() / 60;
  const remainingHours = isToday
    ? clamp(activeEndHourExclusive - Math.max(activeStartHour, currentHour), 1, activeEndHourExclusive - activeStartHour)
    : (activeEndHourExclusive - activeStartHour);

  const currentSteps = args.currentTotalSteps ?? null;
  const remainingToCap = currentSteps == null ? capSteps : Math.max(0, capSteps - currentSteps);
  const recommendedPacePerHour = Number.isFinite(remainingToCap)
    ? Math.max(0, roundToNearest(remainingToCap / remainingHours, 25))
    : null;

  // If we have a strong "down" note, keep readiness from drifting upward too much.
  if (notePenalty(daily?.notes) > 0) readiness = clamp01(readiness - 0.03);

  return {
    baselineSteps,
    minSteps,
    capSteps,
    readiness,
    recommendedPacePerHour,
    signals,
  };
}
