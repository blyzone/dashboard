import { addDays, format, parseISO } from 'date-fns';
import { enforceRateLimit } from '@/lib/api-utils';
import { parseDateParam } from '@/lib/validators';
import { queryInflux } from '@/lib/influxdb';
import {
  calculateSleepScore,
  normalizeSleepDurationToMs,
  normalizeSleepStageSummary,
} from '@/lib/health-calculations';
import { getSleepDateFromSession } from '@/lib/sleep-utils';
import type { SleepSession, SleepStageSummary, TrendPoint } from '@/lib/types';

const metricQueries: Record<string, (start: string, end: string) => string> = {
  heart_rate: (start, end) => `
    SELECT date, AVG(heart_rate) AS value
    FROM fitbit_heart_intraday
    WHERE date >= '${start}' AND date <= '${end}'
    GROUP BY date
    ORDER BY date ASC
  `,
  steps: (start, end) => `
    SELECT date, SUM(steps) AS value
    FROM fitbit_steps_intraday
    WHERE date >= '${start}' AND date <= '${end}' AND steps >= 60
    GROUP BY date
    ORDER BY date ASC
  `,
  hrv: (start, end) => `
    SELECT date, rmssd_nightly AS value
    FROM fitbit_hrv_summary
    WHERE date >= '${start}' AND date <= '${end}'
    ORDER BY date ASC
  `,
  spo2: (start, end) => `
    SELECT date, AVG(spo2_percentage) AS value
    FROM fitbit_spo2_intraday
    WHERE date >= '${start}' AND date <= '${end}'
    GROUP BY date
    ORDER BY date ASC
  `,
  temperature: (start, end) => `
    SELECT date, AVG(nightly_relative_temperature) AS value
    FROM fitbit_temperature_skin
    WHERE date >= '${start}' AND date <= '${end}'
    GROUP BY date
    ORDER BY date ASC
  `,
  sleep: () => '',
};

export async function GET(
  request: Request,
  { params }: { params: { metric: string } },
) {
  const rateLimit = enforceRateLimit(request, 'trends');
  if (rateLimit) return rateLimit;

  const url = new URL(request.url);
  const dateParam = url.searchParams.get('date');
  const rangeParam = url.searchParams.get('range');

  try {
    const metric = params.metric;
    const date = dateParam ? parseDateParam(dateParam) : format(new Date(), 'yyyy-MM-dd');
    const end = parseISO(date);
    const rangeValue = rangeParam ? Number(rangeParam) : 7;
    const rangeDays = Number.isFinite(rangeValue)
      ? Math.min(180, Math.max(1, Math.trunc(rangeValue)))
      : 7;
    const start = addDays(end, -(rangeDays - 1));
    const startDate = format(start, 'yyyy-MM-dd');
    const endDate = format(end, 'yyyy-MM-dd');

    if (metric === 'sleep' || metric === 'deep_sleep') {
      const sleepWindowStart = format(addDays(start, -1), 'yyyy-MM-dd');
      const sleepWindowEnd = format(addDays(end, 2), 'yyyy-MM-dd');
      const sessionQuery = `
        SELECT time, duration, efficiency_percent, "minutes_Asleep", "minutes_Awake",
          "minutes_ToFallAsleep", "minutes_AfterWakeup", "timeInBed", sleep_log_id
        FROM fitbit_sleep_session
        WHERE time >= '${sleepWindowStart}T00:00:00Z' AND time < '${sleepWindowEnd}T00:00:00Z'
        ORDER BY time ASC
      `;

      const summaryQuery = `
        SELECT time, stage, total_minutes, count, sleep_log_id
        FROM fitbit_sleep_stage_summary
        WHERE time >= '${sleepWindowStart}T00:00:00Z' AND time < '${sleepWindowEnd}T00:00:00Z'
      `;

      const [sessions, summaries] = await Promise.all([
        queryInflux<SleepSession>(sessionQuery),
        queryInflux<SleepStageSummary>(summaryQuery),
      ]);

      const summaryById = summaries.reduce((acc, summary) => {
        const existing = acc.get(summary.sleep_log_id) ?? [];
        existing.push(summary);
        acc.set(summary.sleep_log_id, existing);
        return acc;
      }, new Map<string, SleepStageSummary[]>());

      const sessionByDate = new Map<string, SleepSession>();
      for (const session of sessions) {
        const sleepDate = getSleepDateFromSession(session);
        if (!sleepDate || sleepDate < startDate || sleepDate > endDate) continue;
        const current = sessionByDate.get(sleepDate);
        if (!current) {
          sessionByDate.set(sleepDate, session);
          continue;
        }
        if (normalizeSleepDurationToMs(session.duration) > normalizeSleepDurationToMs(current.duration)) {
          sessionByDate.set(sleepDate, session);
        }
      }

      const data: TrendPoint[] = Array.from(sessionByDate.entries())
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([sleepDate, session]) => ({
          date: sleepDate,
          value: (() => {
            const normalized = normalizeSleepStageSummary(
              summaryById.get(session.sleep_log_id) ?? [],
            );
            if (metric === 'sleep') {
              return calculateSleepScore(session, normalized) ?? 0;
            }
            const deepStage = normalized.find((stage) => stage.stage === 'deep');
            return deepStage?.total_minutes ?? 0;
          })(),
        }));

      return Response.json({ data });
    }

    if (metric === 'neuropathy') {
      const endExclusive = format(addDays(end, 1), 'yyyy-MM-dd');
      const neuropathyQuery = `
        SELECT date_trunc('day', time) AS date, AVG(CAST(answer AS DOUBLE)) AS value
        FROM health_questionnaire
        WHERE time >= '${startDate}T00:00:00Z' AND time < '${endExclusive}T00:00:00Z'
          AND source = 'neuropathy_bot'
          AND question_id IN ('q_burning','q_tingling','q_numbness','q_temp_sensitivity')
        GROUP BY 1
        ORDER BY 1
      `;
      const data = await queryInflux<TrendPoint>(neuropathyQuery);
      return Response.json({ data });
    }

    const queryBuilder = metricQueries[metric];

    if (!queryBuilder) {
      return Response.json({ error: 'Unsupported metric' }, { status: 400 });
    }

    const query = queryBuilder(startDate, endDate);
    const data = await queryInflux<TrendPoint>(query);
    return Response.json({ data });
  } catch (error) {
    return Response.json(
      { error: (error as Error).message },
      { status: 500 },
    );
  }
}
