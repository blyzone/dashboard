import { z } from 'zod';
import { enforceRateLimit } from '@/lib/api-utils';
import { parseDateParam } from '@/lib/validators';
import { queryInflux, writeInflux } from '@/lib/influxdb';
import type { Annotation } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const annotationSchema = z.object({
  date: z.string().regex(/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/),
  note: z.string().min(1),
  tags: z.array(z.string()).default([]),
  time: z.string().optional(),
});

function escapeLineValue(value: string) {
  return value.replace(/"/g, '\\"');
}

function isMissingAnnotationsTable(error: unknown) {
  const message = (error instanceof Error ? error.message : String(error)).toLowerCase();
  if (!message.includes('health_annotations')) return false;
  return (
    message.includes('not found') ||
    message.includes('does not exist') ||
    message.includes('unknown') ||
    message.includes('table')
  );
}

export async function GET(request: Request) {
  const rateLimit = enforceRateLimit(request, 'annotations');
  if (rateLimit) return rateLimit;

  const url = new URL(request.url);
  const date = url.searchParams.get('date');

  if (!date) {
    return Response.json({ error: 'Missing date query parameter' }, { status: 400 });
  }

  try {
    const parsedDate = parseDateParam(date);
    const query = `
      SELECT time, date, note, tags
      FROM health_annotations
      WHERE date = '${parsedDate}'
      ORDER BY time ASC
    `;

    const data = await queryInflux<Annotation>(query);
    const normalized = data.map((item) => {
      const rawTags: unknown = item.tags;
      return {
        ...item,
        tags: Array.isArray(rawTags)
          ? rawTags
          : typeof rawTags === 'string'
            ? rawTags.split(',').map((tag: string) => tag.trim()).filter(Boolean)
            : [],
      };
    });
    return Response.json({ data: normalized });
  } catch (error) {
    if (isMissingAnnotationsTable(error)) {
      return Response.json({ data: [], warning: 'Annotations table not found' });
    }
    return Response.json(
      { error: (error as Error).message },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const rateLimit = enforceRateLimit(request, 'annotations');
  if (rateLimit) return rateLimit;

  try {
    const body = annotationSchema.parse(await request.json());
    const date = parseDateParam(body.date);
    const tags = body.tags.map((tag) => tag.trim()).filter(Boolean);
    const note = escapeLineValue(body.note);

    const timestamp = body.time
      ? Date.parse(`${date}T${body.time}Z`)
      : Date.parse(`${date}T12:00:00Z`);

    const timestampNs = Number.isNaN(timestamp)
      ? Date.now() * 1_000_000
      : timestamp * 1_000_000;

    const line = `health_annotations,date=${date} tags="${tags.join(',')}",note="${note}" ${timestampNs}`;

    await writeInflux(line);

    return Response.json({ status: 'ok' }, { status: 201 });
  } catch (error) {
    return Response.json(
      { error: (error as Error).message },
      { status: 500 },
    );
  }
}
