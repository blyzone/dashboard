import { addDays, format, parseISO } from 'date-fns';
import { normalizeSleepDurationToMs } from './health-calculations';

type SessionLike = {
  time: string | number | Date;
  duration: number;
};

function toEpochMs(value: string | number | Date): number | null {
  if (value instanceof Date) {
    const ms = value.getTime();
    return Number.isFinite(ms) ? ms : null;
  }

  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return null;
    return value > 1_000_000_000_000 ? value : value * 1000;
  }

  const numeric = Number(value);
  if (Number.isFinite(numeric)) {
    return numeric > 1_000_000_000_000 ? numeric : numeric * 1000;
  }

  const parsed = new Date(value).getTime();
  return Number.isFinite(parsed) ? parsed : null;
}

function formatDateInTimezone(epochMs: number, timeZone: string) {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const parts = formatter.formatToParts(new Date(epochMs));
  const year = parts.find((part) => part.type === 'year')?.value;
  const month = parts.find((part) => part.type === 'month')?.value;
  const day = parts.find((part) => part.type === 'day')?.value;
  if (!year || !month || !day) return null;
  return `${year}-${month}-${day}`;
}

export function resolveSleepTimezone() {
  const configured = process.env.FALLBACK_TIMEZONE?.trim();
  if (!configured) return 'UTC';
  try {
    // eslint-disable-next-line no-new
    new Intl.DateTimeFormat('en-US', { timeZone: configured });
    return configured;
  } catch {
    return 'UTC';
  }
}

export function getSleepDateFromSession(
  session: SessionLike,
  timeZone = resolveSleepTimezone(),
) {
  const startMs = toEpochMs(session.time);
  if (startMs == null) return null;
  const endMs = startMs + normalizeSleepDurationToMs(session.duration);
  return formatDateInTimezone(endMs, timeZone);
}

export function selectSessionForDate<T extends SessionLike>(
  sessions: T[],
  targetDate: string,
  timeZone = resolveSleepTimezone(),
) {
  let selected: T | null = null;
  for (const session of sessions) {
    const sleepDate = getSleepDateFromSession(session, timeZone);
    if (sleepDate !== targetDate) continue;
    if (!selected) {
      selected = session;
      continue;
    }

    const selectedDuration = normalizeSleepDurationToMs(selected.duration);
    const currentDuration = normalizeSleepDurationToMs(session.duration);
    if (currentDuration > selectedDuration) {
      selected = session;
    }
  }

  return selected;
}

export function getSleepQueryWindow(date: string, paddingDays = 0) {
  const center = parseISO(date);
  const start = addDays(center, -paddingDays);
  const end = addDays(center, paddingDays + 1);
  return {
    start: format(start, "yyyy-MM-dd'T'00:00:00'Z'"),
    end: format(end, "yyyy-MM-dd'T'00:00:00'Z'"),
  };
}
