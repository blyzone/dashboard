import { format, parseISO } from 'date-fns';
import type {
  HeartRatePoint,
  HrvIntradayPoint,
  SleepStageEvent,
  StepsPoint,
  Spo2Point,
} from './types';

type DateInput = string | number | Date;

function coerceEpochMs(value: string | number | bigint): number | null {
  let raw = '';
  let big: bigint;

  if (typeof value === 'bigint') {
    big = value;
    raw = value.toString();
  } else if (typeof value === 'number') {
    if (!Number.isFinite(value)) return null;
    if (!Number.isInteger(value)) {
      const msGuess = value > 1e12 ? Math.round(value) : Math.round(value * 1000);
      return Number.isFinite(msGuess) ? msGuess : null;
    }
    raw = Math.trunc(value).toString();
    try {
      big = BigInt(raw);
    } catch {
      return null;
    }
  } else {
    const trimmed = value.trim();
    if (!/^\d+$/.test(trimmed)) return null;
    raw = trimmed;
    try {
      big = BigInt(trimmed);
    } catch {
      return null;
    }
  }

  const digits = raw.length;
  if (digits <= 10) return Number(big) * 1000; // seconds
  if (digits <= 13) return Number(big); // milliseconds
  if (digits <= 16) return Number(big / 1_000n); // microseconds
  return Number(big / 1_000_000n); // nanoseconds
}

function toDate(value: DateInput) {
  if (value instanceof Date) return value;
  if (typeof value === 'number') {
    const epochMs = coerceEpochMs(value);
    return epochMs != null ? new Date(epochMs) : new Date(value);
  }
  const parsed = parseISO(value);
  if (!Number.isNaN(parsed.getTime())) return parsed;
  if (typeof value === 'string') {
    const epochMs = coerceEpochMs(value);
    if (epochMs != null) return new Date(epochMs);
    const normalized = value.includes(' ') && !value.includes('T')
      ? value.replace(' ', 'T')
      : value;
    return new Date(normalized);
  }
  return new Date(value);
}

function coerceNumber(value: unknown) {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function isValidDate(date: Date) {
  return Number.isFinite(date.getTime());
}

export function toTimestamp(value: DateInput) {
  const date = toDate(value);
  return isValidDate(date) ? date.getTime() : null;
}

export function formatTimeLabel(value: DateInput) {
  const date = toDate(value);
  if (!isValidDate(date)) return '';
  return format(date, 'HH:mm');
}

export function formatDayLabel(value: DateInput) {
  const date = toDate(value);
  if (!isValidDate(date)) return '';
  return format(date, 'EEEE, MMM d, yyyy');
}

export function mapHeartRateSeries(points: HeartRatePoint[]) {
  return points
    .map((point) => {
      const rawTime = toTimestamp(point.time);
      const value = coerceNumber(point.heart_rate);
      if (rawTime == null || value == null) return null;
      return {
        time: formatTimeLabel(rawTime),
        value,
        rawTime,
      };
    })
    .filter((point): point is { time: string; value: number; rawTime: number } => point != null);
}

export function mapStepsSeries(points: StepsPoint[]) {
  return points
    .map((point) => {
      const rawTime = toTimestamp(point.time);
      const value = coerceNumber(point.steps);
      if (rawTime == null || value == null) return null;
      return {
        time: formatTimeLabel(rawTime),
        value,
        rawTime,
        isNoise: value < 60,
      };
    })
    .filter((point): point is { time: string; value: number; rawTime: number; isNoise: boolean } => point != null);
}

export function mapHrvSeries(points: HrvIntradayPoint[]) {
  return points
    .map((point) => {
      const rawTime = toTimestamp(point.time);
      if (rawTime == null) return null;
      return {
        time: formatTimeLabel(rawTime),
        rmssd: point.rmssd,
        coverage: point.coverage,
        hf_power: point.hf_power,
        lf_power: point.lf_power,
        rawTime,
      };
    })
    .filter((point): point is { time: string; rmssd: number; coverage: number; hf_power: number; lf_power: number; rawTime: number } => point != null);
}

export function mapSpo2Series(points: Spo2Point[]) {
  return points
    .map((point) => {
      const value = coerceNumber(point.spo2_percentage);
      const rawTime = toTimestamp(point.time);
      return value == null
        || rawTime == null
        ? null
        : {
            time: formatTimeLabel(rawTime),
            value,
            rawTime,
          };
    })
    .filter((point): point is { time: string; value: number; rawTime: number } => point != null);
}

export const SLEEP_STAGE_ORDER = ['deep', 'light', 'rem', 'wake'] as const;

export const SLEEP_STAGE_COLORS: Record<string, string> = {
  deep: '#22d3ee',
  rem: '#38bdf8',
  light: '#7dd3fc',
  wake: '#94a3b8', // Softer, neutral slate for wake
};

export function mapSleepHypnogram(events: SleepStageEvent[]) {
  return events
    .map((event) => ({
      time: formatTimeLabel(event.time),
      stage: event.stage,
      value: SLEEP_STAGE_ORDER.indexOf(event.stage),
      duration: event.duration_seconds,
      rawTime: toTimestamp(event.time) ?? NaN,
    }))
    .filter((event) => event.value >= 0 && Number.isFinite(event.rawTime));
}
