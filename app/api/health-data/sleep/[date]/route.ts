import { queryInflux } from '@/lib/influxdb';
import { enforceRateLimit, toIsoTimestamp } from '@/lib/api-utils';
import { parseDateParam } from '@/lib/validators';
import {
  normalizeSleepDurationToMs,
  normalizeSleepStage,
  normalizeSleepStageSummary,
} from '@/lib/health-calculations';
import { getSleepQueryWindow, selectSessionForDate } from '@/lib/sleep-utils';
import type {
  SleepSession,
  SleepStageEvent,
  SleepStageSummary,
} from '@/lib/types';

// Define raw data types from InfluxDB (with numeric timestamps)
type RawSleepSession = {
  time: string | number | Date;
  duration: number;
  efficiency_percent: number;
  minutes_Asleep: number;
  minutes_Awake: number;
  minutes_ToFallAsleep: number;
  minutes_AfterWakeup: number;
  timeInBed: number;
  sleep_log_id: string;
};

type RawSleepStageSummary = {
  time: unknown;
  stage: string;
  total_minutes: number;
  count: number;
  sleep_log_id: string;
};

type RawSleepStageEvent = {
  time: unknown;
  stage: string;
  duration_seconds: number;
  sleep_log_id: string;
};

function convertSleepSession(raw: RawSleepSession | null): SleepSession | null {
  if (!raw) return null;
  const isoTime = toIsoTimestamp(raw.time);
  if (!isoTime) return null;

  return {
    ...raw,
    duration: normalizeSleepDurationToMs(raw.duration),
    time: isoTime,
  };
}

function convertSleepStageSummary(raw: RawSleepStageSummary[]): SleepStageSummary[] {
  return raw
    .map((item) => {
      const stage = normalizeSleepStage(item.stage);
      const isoTime = toIsoTimestamp(item.time);
      if (!stage || !isoTime) return null;

      return {
        ...item,
        stage,
        time: isoTime,
      } as SleepStageSummary;
    })
    .filter((item): item is SleepStageSummary => item != null);
}

function convertSleepStageEvent(raw: RawSleepStageEvent[]): SleepStageEvent[] {
  return raw
    .map((item) => {
      const stage = normalizeSleepStage(item.stage);
      const isoTime = toIsoTimestamp(item.time);
      if (!stage || !isoTime) return null;

      return {
        ...item,
        stage,
        time: isoTime,
      } as SleepStageEvent;
    })
    .filter((item): item is SleepStageEvent => item != null);
}

export async function GET(
  request: Request,
  { params }: { params: { date: string } },
) {
  const rateLimit = enforceRateLimit(request, 'sleep');
  if (rateLimit) return rateLimit;

  try {
    const date = parseDateParam(params.date);
    const dayWindow = getSleepQueryWindow(date);
    const sessionWindow = getSleepQueryWindow(date, 1);

    const sessionQuery = `
      SELECT time, duration, efficiency_percent, "minutes_Asleep", "minutes_Awake",
        "minutes_ToFallAsleep", "minutes_AfterWakeup", "timeInBed", sleep_log_id
      FROM fitbit_sleep_session
      WHERE time >= '${sessionWindow.start}' AND time < '${sessionWindow.end}'
      ORDER BY time DESC
    `;

    const rawSessionRows = await queryInflux<RawSleepSession>(sessionQuery);
    const selectedSession = selectSessionForDate(rawSessionRows, date);
    const session = convertSleepSession(selectedSession ?? null);

    let stageSummary: SleepStageSummary[] = [];
    let stageEvents: SleepStageEvent[] = [];

    if (session?.sleep_log_id) {
      const summaryQuery = `
        SELECT time, stage, total_minutes, count, sleep_log_id
        FROM fitbit_sleep_stage_summary
        WHERE sleep_log_id = '${session.sleep_log_id}'
      `;

      const eventsQuery = `
        SELECT time, stage, duration_seconds, sleep_log_id
        FROM fitbit_sleep_stage_event
        WHERE sleep_log_id = '${session.sleep_log_id}'
        ORDER BY time ASC
      `;

      const [rawStageSummary, rawStageEvents] = await Promise.all([
        queryInflux<RawSleepStageSummary>(summaryQuery),
        queryInflux<RawSleepStageEvent>(eventsQuery),
      ]);

      stageSummary = convertSleepStageSummary(rawStageSummary);
      stageEvents = convertSleepStageEvent(rawStageEvents);
    } else {
      const summaryQuery = `
        SELECT time, stage, total_minutes, count, sleep_log_id
        FROM fitbit_sleep_stage_summary
        WHERE time >= '${dayWindow.start}' AND time < '${dayWindow.end}'
      `;

      const eventsQuery = `
        SELECT time, stage, duration_seconds, sleep_log_id
        FROM fitbit_sleep_stage_event
        WHERE time >= '${dayWindow.start}' AND time < '${dayWindow.end}'
        ORDER BY time ASC
      `;

      const [rawStageSummary, rawStageEvents] = await Promise.all([
        queryInflux<RawSleepStageSummary>(summaryQuery),
        queryInflux<RawSleepStageEvent>(eventsQuery),
      ]);

      stageSummary = convertSleepStageSummary(rawStageSummary);
      stageEvents = convertSleepStageEvent(rawStageEvents);
    }

    const normalizedSummary = normalizeSleepStageSummary(stageSummary);

    return Response.json({ session, stageSummary: normalizedSummary, stageEvents });
  } catch (error) {
    return Response.json(
      { error: (error as Error).message },
      { status: 500 },
    );
  }
}
