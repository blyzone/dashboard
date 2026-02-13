import type {
  HeartRatePoint,
  HrvSummary,
  SleepSession,
  SleepStageSummary,
  StepsPoint,
} from './types';
import { HEALTH_THRESHOLDS } from './constants';

const CANONICAL_SLEEP_STAGES = ['deep', 'light', 'rem', 'wake'] as const;
type CanonicalSleepStage = (typeof CANONICAL_SLEEP_STAGES)[number];

const SLEEP_STAGE_ALIASES: Record<string, CanonicalSleepStage> = {
  deep: 'deep',
  light: 'light',
  rem: 'rem',
  wake: 'wake',
  awake: 'wake',
  asleep: 'light',
  restless: 'light',
};

export const HR_ZONES: Record<string, { min?: number; max?: number; color: string; label: string }> = {
  resting: { max: 60, color: 'hsl(var(--recovery))', label: 'Resting' },
  fatBurn: { min: 60, max: 100, color: 'hsl(var(--recovery))', label: 'Fat Burn' },
  cardio: { min: 100, max: 140, color: 'hsl(var(--strain))', label: 'Cardio' },
  peak: { min: 140, color: 'hsl(var(--strain))', label: 'Peak' },
};

export function getHeartRateZone(bpm: number) {
  if (HR_ZONES.resting.max != null && bpm < HR_ZONES.resting.max) return HR_ZONES.resting;
  if (HR_ZONES.fatBurn.max != null && bpm < HR_ZONES.fatBurn.max) return HR_ZONES.fatBurn;
  if (HR_ZONES.cardio.max != null && bpm < HR_ZONES.cardio.max) return HR_ZONES.cardio;
  return HR_ZONES.peak;
}

export function calculateHeartRateStats(points: HeartRatePoint[]) {
  if (!points.length) {
    return { min: null, max: null, avg: null };
  }

  let min: number | null = null;
  let max: number | null = null;
  let sum = 0;
  let count = 0;

  for (const point of points) {
    const value = point.heart_rate;
    if (!Number.isFinite(value)) {
      continue;
    }
    min = min == null ? value : Math.min(min, value);
    max = max == null ? value : Math.max(max, value);
    sum += value;
    count += 1;
  }

  return {
    min,
    max,
    avg: count ? Math.round(sum / count) : null,
  };
}

export function calculateActiveMinutes(points: HeartRatePoint[], threshold = 100) {
  if (!points.length) return null;
  const activePoints = points.filter((point) => point.heart_rate >= threshold);
  return activePoints.length;
}

export function calculateTotalSteps(points: StepsPoint[]) {
  if (!points.length) return null;
  let total = 0;
  let count = 0;
  for (const point of points) {
    if (!Number.isFinite(point.steps)) continue;
    // Filter out steps below 60 to exclude noise from calculations
    if (point.steps >= 60) {
      total += point.steps;
      count += 1;
    }
  }
  return count ? total : null;
}

// Function to calculate total steps without filtering (for reference)
export function calculateTotalStepsUnfiltered(points: StepsPoint[]) {
  if (!points.length) return null;
  let total = 0;
  let count = 0;
  for (const point of points) {
    if (!Number.isFinite(point.steps)) continue;
    total += point.steps;
    count += 1;
  }
  return count ? total : null;
}

export function normalizeSleepDurationToMs(duration: number | null | undefined) {
  const value = Number(duration);
  if (!Number.isFinite(value) || value <= 0) return 0;
  // Fitbit sleep duration is milliseconds; keep compatibility with seconds if encountered.
  return value > 1_000_000 ? value : value * 1000;
}

export function normalizeSleepStage(stage: string | null | undefined): CanonicalSleepStage | null {
  if (!stage) return null;
  const normalized = stage.trim().toLowerCase();
  return SLEEP_STAGE_ALIASES[normalized] ?? null;
}

export function normalizeSleepStageSummary(stageSummary: SleepStageSummary[] = []) {
  if (!stageSummary.length) return [];

  const byStage = new Map<SleepStageSummary['stage'], SleepStageSummary>();

  for (const stage of stageSummary) {
    const canonicalStage = normalizeSleepStage(stage.stage);
    if (!canonicalStage) continue;

    const normalizedStage = {
      ...stage,
      stage: canonicalStage,
    } as SleepStageSummary;

    const existing = byStage.get(normalizedStage.stage);
    if (!existing) {
      byStage.set(normalizedStage.stage, normalizedStage);
      continue;
    }

    const stageTime = new Date(normalizedStage.time).getTime();
    const existingTime = new Date(existing.time).getTime();

    byStage.set(normalizedStage.stage, {
      ...normalizedStage,
      time: stageTime >= existingTime ? normalizedStage.time : existing.time,
      total_minutes: Math.max(existing.total_minutes, normalizedStage.total_minutes),
      count: Math.max(existing.count, normalizedStage.count),
    });
  }

  return Array.from(byStage.values());
}

export function calculateSleepScore(
  session?: SleepSession | null,
  stageSummary?: SleepStageSummary[],
) {
  if (!session) return null;

  const normalizedSummary = normalizeSleepStageSummary(stageSummary ?? []);
  const deep = normalizedSummary.find((s) => s.stage === 'deep');
  const rem = normalizedSummary.find((s) => s.stage === 'rem');
  const deepMinutes = deep?.total_minutes ?? 0;
  const remMinutes = rem?.total_minutes ?? 0;

  const asleepMinutes = session.minutes_Asleep || 0;
  const efficiency = session.efficiency_percent || 0;
  const onsetLatency = session.minutes_ToFallAsleep || 0;
  const waso = session.minutes_Awake || 0; // wake after sleep onset

  // --- Duration (30%) ---
  // Ideal: 420–540 min (7–9h). Bell curve centered on 480 min.
  // Penalise both too short and too long sleep.
  let durationScore: number;
  if (asleepMinutes >= 420 && asleepMinutes <= 540) {
    durationScore = 100;
  } else if (asleepMinutes < 420) {
    durationScore = Math.max(0, (asleepMinutes / 420) * 100);
  } else {
    // Oversleep penalty — gentle decline past 9h
    durationScore = Math.max(0, 100 - ((asleepMinutes - 540) / 120) * 40);
  }

  // --- Efficiency (25%) ---
  // 90%+ is excellent, 85% is good, below 75% is poor
  const efficiencyScore = Math.min(100, Math.max(0, ((efficiency - 60) / 30) * 100));

  // --- Deep sleep (20%) ---
  // Ideal: 15–20% of total sleep. Below 10% is poor, above 25% doesn't add benefit.
  const deepPct = asleepMinutes > 0 ? (deepMinutes / asleepMinutes) * 100 : 0;
  let deepScore: number;
  if (deepPct >= 15 && deepPct <= 25) {
    deepScore = 100;
  } else if (deepPct < 15) {
    deepScore = Math.max(0, (deepPct / 15) * 100);
  } else {
    deepScore = Math.max(60, 100 - ((deepPct - 25) / 15) * 40);
  }

  // --- REM sleep (15%) ---
  // Ideal: 20–25% of total sleep. Below 15% is poor.
  const remPct = asleepMinutes > 0 ? (remMinutes / asleepMinutes) * 100 : 0;
  let remScore: number;
  if (remPct >= 20 && remPct <= 30) {
    remScore = 100;
  } else if (remPct < 20) {
    remScore = Math.max(0, (remPct / 20) * 100);
  } else {
    remScore = Math.max(60, 100 - ((remPct - 30) / 15) * 40);
  }

  // --- Disruption (10%) ---
  // Penalise long onset latency (>20 min) and excessive WASO (>30 min)
  const onsetPenalty = Math.min(50, Math.max(0, (onsetLatency - 10) / 30 * 50));
  const wasoPenalty = Math.min(50, Math.max(0, (waso - 20) / 60 * 50));
  const disruptionScore = Math.max(0, 100 - onsetPenalty - wasoPenalty);

  const score = durationScore * 0.30
    + efficiencyScore * 0.25
    + deepScore * 0.20
    + remScore * 0.15
    + disruptionScore * 0.10;

  return Math.round(Math.min(100, Math.max(0, score)));
}

export function calculateHrvRecoveryStatus(
  hrv?: HrvSummary | null,
  baseline = 40,
) {
  if (!hrv || !hrv.rmssd_nightly) {
    return {
      status: 'No HRV data',
      severity: 'muted' as const,
    };
  }

  const value = hrv.rmssd_nightly;

  if (value > baseline * 1.1) {
    return { status: 'Excellent Recovery', severity: 'good' as const };
  }

  if (value > baseline * 0.9) {
    return { status: 'Normal', severity: 'moderate' as const };
  }

  return { status: 'Low Recovery - Consider Rest', severity: 'low' as const };
}

export function movingAverage(values: number[], windowSize: number) {
  if (windowSize <= 1) return values;
  const result: number[] = [];

  for (let i = 0; i < values.length; i += 1) {
    const windowStart = Math.max(0, i - windowSize + 1);
    const windowValues = values
      .slice(windowStart, i + 1)
      .filter((value) => Number.isFinite(value));
    if (!windowValues.length) {
      result.push(0);
      continue;
    }
    const average =
      windowValues.reduce((sum, value) => sum + value, 0) / windowValues.length;
    result.push(Number(average.toFixed(2)));
  }

  return result;
}

export function trendDelta(current?: number | null, previous?: number | null) {
  if (current == null || previous == null || previous === 0) {
    return { delta: null, direction: 'flat' as const };
  }

  const change = ((current - previous) / previous) * 100;
  return {
    delta: Number(change.toFixed(1)),
    direction: change > 0 ? ('up' as const) : change < 0 ? ('down' as const) : ('flat' as const),
  };
}

export interface AfiyahBalance {
  score: number;
  status: 'Optimal' | 'Good' | 'Pay Attention';
  contributingFactors: Array<{ label: string; value: number | null; isPositive: boolean; effect: string }>;
}

interface AfiyahBalanceInput {
  sleepScore: number | null;
  hrv: number | null;
  restingHr: number | null;
  steps: number | null;
  pain: number | null;
}

export function calculateAfiyahBalance(input: AfiyahBalanceInput): AfiyahBalance {
  let score = 0;
  const factors: Array<{ label: string; value: number | null; isPositive: boolean; effect: string }> = [];

  // Weights for different metrics (these are arbitrary and can be tuned)
  const weights = {
    sleepScore: 0.3,
    hrv: 0.25,
    restingHr: 0.2,
    steps: 0.15,
    pain: 0.1,
  };

  // Sleep Score (higher is better)
  if (input.sleepScore != null) {
    const normalized = Math.max(0, Math.min(100, input.sleepScore));
    score += normalized * weights.sleepScore;
    factors.push({
      label: 'Sleep Score',
      value: input.sleepScore,
      isPositive: input.sleepScore >= 70, // Assuming 70+ is good
      effect: input.sleepScore >= 70 ? 'Good' : 'Needs Improvement',
    });
  } else {
    factors.push({ label: 'Sleep Score', value: null, isPositive: false, effect: 'No Data' });
  }

  // HRV (higher is better)
  if (input.hrv != null) {
    const normalized = Math.max(0, Math.min(100, input.hrv / 100 * 50)); // Assuming 50ms is good for 100% contribution
    score += normalized * weights.hrv;
    factors.push({
      label: 'HRV',
      value: input.hrv,
      isPositive: input.hrv >= 40, // Assuming 40+ is good
      effect: input.hrv >= 40 ? 'Strong' : 'Low',
    });
  } else {
    factors.push({ label: 'HRV', value: null, isPositive: false, effect: 'No Data' });
  }

  // Resting HR (lower is better)
  if (input.restingHr != null) {
    const normalized = Math.max(0, Math.min(100, (100 - input.restingHr) / 50 * 50)); // Assuming ideal resting HR around 50, higher is worse
    score += normalized * weights.restingHr;
    factors.push({
      label: 'Resting HR',
      value: input.restingHr,
      isPositive: input.restingHr <= 70, // Assuming <= 70 is good
      effect: input.restingHr <= 70 ? 'Good' : 'Elevated',
    });
  } else {
    factors.push({ label: 'Resting HR', value: null, isPositive: false, effect: 'No Data' });
  }

  // Steps (higher is better)
  if (input.steps != null) {
    const stepsDenom = HEALTH_THRESHOLDS.STEPS_ACTIVE_THRESHOLD || 1;
    const normalized = Math.max(0, Math.min(100, (input.steps / stepsDenom) * 100));
    score += normalized * weights.steps;
    factors.push({
      label: 'Steps',
      value: input.steps,
      isPositive: input.steps >= HEALTH_THRESHOLDS.STEPS_ACTIVE_THRESHOLD,
      effect:
        input.steps >= HEALTH_THRESHOLDS.STEPS_ACTIVE_THRESHOLD
          ? 'Active'
          : input.steps < HEALTH_THRESHOLDS.STEPS_MINIMAL_THRESHOLD
            ? 'Low'
            : 'Moderate',
    });
  } else {
    factors.push({ label: 'Steps', value: null, isPositive: false, effect: 'No Data' });
  }

  // Pain (lower is better)
  if (input.pain != null) {
    const normalized = Math.max(0, Math.min(100, (10 - input.pain) * 10)); // Assuming 0 pain is 100% contribution
    score += normalized * weights.pain;
    factors.push({
      label: 'Pain',
      value: input.pain,
      isPositive: input.pain <= 3, // Assuming <= 3 is low pain
      effect: input.pain <= 3 ? 'Low' : 'Elevated',
    });
  } else {
    factors.push({ label: 'Pain', value: null, isPositive: false, effect: 'No Data' });
  }

  let status: AfiyahBalance['status'] = 'Pay Attention';
  if (score >= 80) {
    status = 'Optimal';
  } else if (score >= 50) {
    status = 'Good';
  }

  return { score: Math.round(score), status, contributingFactors: factors };
}
