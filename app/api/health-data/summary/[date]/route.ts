import { addDays, format, parseISO } from 'date-fns';
import {
  calculateSleepScore,
  normalizeSleepDurationToMs,
} from '@/lib/health-calculations';
import { queryInflux } from '@/lib/influxdb';
import { enforceRateLimit } from '@/lib/api-utils';
import { parseDateParam } from '@/lib/validators';
import {
  getSleepQueryWindow,
  selectSessionForDate,
} from '@/lib/sleep-utils';
import type {
  DailySummary,
  HrvSummary,
  SleepSession,
  SleepStageSummary,
  NeuropathyZonePoint,
  NeuropathyDailySummary,
} from '@/lib/types';

type QuestionnaireRow = {
  time: string;
  question_id: unknown;
  answer: unknown;
  source?: unknown;
};

function normalizeCell(value: unknown): string | null {
  if (value == null) return null;
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  if (typeof value === 'object') {
    const record = value as Record<string, unknown>;
    const candidate =
      record.value ??
      record.stringValue ??
      record.scalar ??
      record.text ??
      record.data;
    if (typeof candidate === 'string' || typeof candidate === 'number' || typeof candidate === 'boolean') {
      return String(candidate);
    }
  }
  return null;
}

function getDateRange(date: string) {
  const start = parseISO(date);
  const end = addDays(start, 1);
  return {
    start: format(start, "yyyy-MM-dd'T'00:00:00'Z'"),
    end: format(end, "yyyy-MM-dd'T'00:00:00'Z'"),
  };
}

function normalizeSleepSession(session: SleepSession | null): SleepSession | null {
  if (!session) return null;
  return {
    ...session,
    duration: normalizeSleepDurationToMs(session.duration),
    time: new Date(session.time).toISOString(),
  };
}

export async function GET(
  request: Request,
  { params }: { params: { date: string } },
) {
  const rateLimit = enforceRateLimit(request, 'summary');
  if (rateLimit) return rateLimit;

  try {
    const date = parseDateParam(params.date);
    const { searchParams } = new URL(request.url);
    const include = searchParams.get('include') || '';
    const includeNeuropathy = include.split(',').includes('neuropathy');
    const { start, end } = getDateRange(date);
    const sessionWindow = getSleepQueryWindow(date, 1);

    const hrQuery = `
      SELECT AVG(heart_rate) AS avg_heart_rate,
        MIN(heart_rate) AS min_heart_rate
      FROM fitbit_heart_intraday
      WHERE date = '${date}'
    `;

    const activeMinutesQuery = `
      SELECT COUNT(heart_rate) AS active_minutes
      FROM fitbit_heart_intraday
      WHERE date = '${date}' AND heart_rate >= 100
    `;

    const stepsQuery = `
      SELECT SUM(steps) AS total_steps
      FROM fitbit_steps_intraday
      WHERE date = '${date}' AND steps >= 60
    `;

    const spo2Query = `
      SELECT AVG(spo2_percentage) AS avg_spo2
      FROM fitbit_spo2_intraday
      WHERE date = '${date}'
    `;

    const hrvQuery = `
      SELECT time, rmssd_nightly, rmssd_count, date
      FROM fitbit_hrv_summary
      WHERE date = '${date}'
      ORDER BY time DESC
      LIMIT 1
    `;

    const sleepQuery = `
      SELECT time, duration, efficiency_percent, "minutes_Asleep", "minutes_Awake",
        "minutes_ToFallAsleep", "minutes_AfterWakeup", "timeInBed", sleep_log_id
      FROM fitbit_sleep_session
      WHERE time >= '${sessionWindow.start}' AND time < '${sessionWindow.end}'
      ORDER BY time DESC
    `;

    const safeQuery = async <T,>(query: string): Promise<T[]> => {
      try {
        return await queryInflux<T>(query);
      } catch {
        return [];
      }
    };

    const [hrRows, activeRows, stepsRows, spo2Rows, hrvRows, sleepRows] =
      await Promise.all([
        safeQuery<{ avg_heart_rate: number; min_heart_rate: number }>(hrQuery),
        safeQuery<{ active_minutes: number }>(activeMinutesQuery),
        safeQuery<{ total_steps: number }>(stepsQuery),
        safeQuery<{ avg_spo2: number }>(spo2Query),
        safeQuery<HrvSummary>(hrvQuery),
        safeQuery<SleepSession>(sleepQuery),
      ]);

    const selectedSession = selectSessionForDate(sleepRows, date);
    const session = normalizeSleepSession(selectedSession ?? null);
    let stageSummary: SleepStageSummary[] = [];

    if (session?.sleep_log_id) {
      const stageQuery = `
        SELECT time, stage, total_minutes, count, sleep_log_id
        FROM fitbit_sleep_stage_summary
        WHERE sleep_log_id = '${session.sleep_log_id}'
      `;

      stageSummary = await safeQuery<SleepStageSummary>(stageQuery);
    }

    const sleepScore = calculateSleepScore(session, stageSummary);

    const summary: DailySummary = {
      date,
      averageHeartRate: hrRows[0]?.avg_heart_rate ?? null,
      restingHeartRate: hrRows[0]?.min_heart_rate ?? null,
      totalSteps: stepsRows[0]?.total_steps ?? null,
      sleepScore,
      hrvRmssd: hrvRows[0]?.rmssd_nightly ?? null,
      spo2Average: spo2Rows[0]?.avg_spo2 ?? null,
      activeMinutes: activeRows[0]?.active_minutes ?? null,
    };

    if (!includeNeuropathy) {
      return Response.json(summary);
    }

    try {
      const questionnaireQueryByDate = `
        SELECT time, question_id, answer
        FROM health_questionnaire
        WHERE date = '${date}'
          AND source = 'neuropathy_bot'
        ORDER BY time DESC
      `;
      const questionnaireQueryByTime = `
        SELECT time, question_id, answer
        FROM health_questionnaire
        WHERE time >= '${start}' AND time < '${end}'
          AND source = 'neuropathy_bot'
        ORDER BY time DESC
      `;

      let rows = await queryInflux<QuestionnaireRow>(questionnaireQueryByDate);
      if (!rows.length) {
        rows = await queryInflux<QuestionnaireRow>(questionnaireQueryByTime);
      }

      if (!rows.length) {
        return Response.json({
          ...summary,
          neuropathy: {
            zones: [],
            daily: null,
          },
        });
      }

      const latestByQuestion = new Map<string, string>();
      for (const row of rows) {
        const questionId = normalizeCell(row.question_id);
        if (!questionId) continue;
        if (!latestByQuestion.has(questionId)) {
          const answer = normalizeCell(row.answer);
          if (answer != null) {
            latestByQuestion.set(questionId, answer);
          }
        }
      }

      const latestTime = rows[0]?.time ?? null;

      const getAnswer = (id: string) => latestByQuestion.get(id) ?? null;
      const getAnswerAny = (ids: string[]) => {
        for (const id of ids) {
          const value = getAnswer(id);
          if (value != null) return value;
        }
        return null;
      };
      const toNumber = (value: string | null) => {
        if (value == null) return null;
        const parsed = Number(value);
        return Number.isFinite(parsed) ? parsed : null;
      };
      const toText = (value: string | null) => {
        if (value == null) return null;
        const trimmed = value.trim();
        if (!trimmed || trimmed.toLowerCase() === 'skipped') return null;
        return trimmed;
      };

      const burning = toNumber(getAnswer('q_burning'));
      const tingling = toNumber(getAnswer('q_tingling'));
      const numbness = toNumber(getAnswer('q_numbness'));
      const tempSensitivity = toNumber(getAnswer('q_temp_sensitivity'));
      const brainFog = toText(getAnswer('brain_fog'));
      const breathingSwallowing = toText(getAnswerAny(['breathing_swallowing', 'breathing']));
      const energyPem = toText(getAnswerAny(['energy_pem', 'energy']));
      const feelingComparison = toText(getAnswer('feeling_comparison'));
      const mentalState = toText(getAnswerAny(['mental_state', 'anxiety']));
      const painNerve = toText(getAnswerAny(['pain_nerve', 'burden']));
      const potsDizziness = toText(getAnswerAny(['pots_dizziness', 'orthostatic']));
      const recoverySense = toText(getAnswerAny(['recovery_sense', 'autonomic']));
      const tinnitus = toText(getAnswer('tinnitus'));

      const zoneHead = toNumber(getAnswer('q_zone_head_face'));
      const zoneUpper = toNumber(getAnswer('q_zone_upper_limbs'));
      const zoneChest = toNumber(getAnswer('q_zone_chest_upper_back'));
      const zoneAbdomen = toNumber(getAnswer('q_zone_abdomen_lower_back'));
      const zoneGroin = toNumber(getAnswer('q_zone_groin_hips'));
      const zoneLower = toNumber(getAnswer('q_zone_lower_limbs'));
      const zoneWhole = toNumber(getAnswer('q_zone_whole_body'));

      const qualityValues = [burning, tingling, numbness, tempSensitivity].filter(
        (value): value is number => value != null,
      );
      const zoneValues = [
        zoneHead,
        zoneUpper,
        zoneChest,
        zoneAbdomen,
        zoneGroin,
        zoneLower,
        zoneWhole,
      ].filter((value): value is number => value != null);

      const avg = (values: number[]) =>
        values.length
          ? Math.round((values.reduce((sum, v) => sum + v, 0) / values.length) * 10) /
            10
          : null;
      const max = (values: number[]) =>
        values.length ? Math.max(...values) : null;

      const overallPain = avg(qualityValues);
      const avgIntensity = zoneValues.length ? avg(zoneValues) : overallPain;
      const maxIntensity = zoneValues.length ? max(zoneValues) : max(qualityValues);
      const note = (() => {
        const raw = getAnswer('optional_note');
        if (!raw || raw.toLowerCase() === 'skipped') return null;
        return raw;
      })();

      const zoneEntries = [
        { zone: 'head_face', intensity: zoneHead },
        { zone: 'upper_limbs', intensity: zoneUpper },
        { zone: 'chest_upper_back', intensity: zoneChest },
        { zone: 'abdomen_lower_back', intensity: zoneAbdomen },
        { zone: 'groin_hips', intensity: zoneGroin },
        { zone: 'lower_limbs', intensity: zoneLower },
        { zone: 'whole_body', intensity: zoneWhole },
      ];

      const zones: NeuropathyZonePoint[] = zoneEntries
        .filter(
          (item): item is { zone: string; intensity: number } =>
            item.intensity != null,
        )
        .map((item) => ({
          ...item,
          time: latestTime ?? new Date().toISOString(),
          date,
        }));

      const daily: NeuropathyDailySummary | null = latestTime
        ? {
            time: latestTime,
            date,
            overall_pain: overallPain,
            burning,
            tingling,
            numbness,
            temp_sensitivity: tempSensitivity,
            fatigue: null,
            brain_fog: brainFog,
            breathing_swallowing: breathingSwallowing,
            energy_pem: energyPem,
            feeling_comparison: feelingComparison,
            mental_state: mentalState,
            pain_nerve: painNerve,
            pots_dizziness: potsDizziness,
            recovery_sense: recoverySense,
            tinnitus,
            avg_intensity: avgIntensity,
            max_intensity: maxIntensity,
            region_count: zoneValues.length,
            trigger: null,
            notes: note,
          }
        : null;

      return Response.json({
        ...summary,
        neuropathy: {
          zones,
          daily,
        },
      });
    } catch {
      return Response.json({
        ...summary,
        neuropathy: {
          zones: [],
          daily: null,
        },
      });
    }
  } catch (error) {
    return Response.json(
      { error: (error as Error).message },
      { status: 500 },
    );
  }
}
