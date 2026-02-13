import { format, addDays, parseISO } from 'date-fns';
import { queryInflux } from '@/lib/influxdb';
import { enforceRateLimit } from '@/lib/api-utils';
import { parseDateParam } from '@/lib/validators';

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

export async function GET(request: Request) {
  const rateLimit = enforceRateLimit(request, 'questionnaire');
  if (rateLimit) return rateLimit;

  const url = new URL(request.url);
  const date = url.searchParams.get('date');

  if (!date) {
    return Response.json({ error: 'Missing date query parameter' }, { status: 400 });
  }

  try {
    const parsedDate = parseDateParam(date);
    const { start, end } = getDateRange(parsedDate);

    const questionnaireQueryByDate = `
      SELECT time, question_id, answer, source
      FROM health_questionnaire
      WHERE date = '${parsedDate}'
        AND source = 'neuropathy_bot'
      ORDER BY time DESC
    `;
    
    const questionnaireQueryByTime = `
      SELECT time, question_id, answer, source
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
      return Response.json({ data: [] });
    }

    // Group by time to create questionnaire entries
    const grouped = new Map<string, { time: string; source: string | null; answers: Record<string, string> }>();
    
    for (const row of rows) {
      const time = row.time;
      const questionId = normalizeCell(row.question_id);
      const answer = normalizeCell(row.answer);
      
      if (!time || !questionId || answer === null) continue;
      
      if (!grouped.has(time)) {
        grouped.set(time, {
          time,
          source: normalizeCell(row.source),
          answers: {}
        });
      }
      
      const entry = grouped.get(time)!;
      entry.answers[questionId] = answer;
    }

    const questionnaireData = Array.from(grouped.values());

    return Response.json({ data: questionnaireData });
  } catch (error) {
    return Response.json(
      { error: (error as Error).message },
      { status: 500 },
    );
  }
}