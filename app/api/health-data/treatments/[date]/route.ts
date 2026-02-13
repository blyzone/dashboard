import { queryInflux } from '@/lib/influxdb';
import { enforceRateLimit } from '@/lib/api-utils';
import { parseDateParam } from '@/lib/validators';
import type { TreatmentLog } from '@/lib/types';

export async function GET(
  request: Request,
  { params }: { params: { date: string } },
) {
  const rateLimit = enforceRateLimit(request, 'treatments');
  if (rateLimit) return rateLimit;

  try {
    const date = parseDateParam(params.date);
    const start = new Date(`${date}T00:00:00Z`);
    const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
    const startIso = start.toISOString();
    const endIso = end.toISOString();

    const queryByDate = `
      SELECT
        time,
        treatment_name,
        treatment_type,
        dosage,
        dose_unit,
        mg_amount,
        vial_mg,
        reconstitution_ml,
        route,
        status,
        stock_remaining_mg,
        source
      FROM health_treatment_logs
      WHERE date = '${date}'
      ORDER BY time DESC
    `;

    const queryByTime = `
      SELECT
        time,
        treatment_name,
        treatment_type,
        dosage,
        dose_unit,
        mg_amount,
        vial_mg,
        reconstitution_ml,
        route,
        status,
        stock_remaining_mg,
        source
      FROM health_treatment_logs
      WHERE time >= '${startIso}' AND time < '${endIso}'
      ORDER BY time DESC
    `;

    const [rowsByDate, rowsByTime] = await Promise.all([
      queryInflux<TreatmentLog>(queryByDate),
      queryInflux<TreatmentLog>(queryByTime),
    ]);

    const merged = [...rowsByDate, ...rowsByTime];
    const unique = new Map<string, TreatmentLog>();
    for (const row of merged) {
      const key = [
        row.time,
        row.treatment_name,
        row.treatment_type,
        row.dosage ?? '',
        row.dose_unit ?? '',
        row.mg_amount ?? '',
        row.vial_mg ?? '',
        row.reconstitution_ml ?? '',
        row.route ?? '',
        row.status ?? '',
        row.stock_remaining_mg ?? '',
        row.source ?? '',
      ].join('|');
      if (!unique.has(key)) unique.set(key, row);
    }

    const data = Array.from(unique.values()).sort(
      (a, b) => new Date(b.time).getTime() - new Date(a.time).getTime(),
    );

    return Response.json({ data });
  } catch (error) {
    return Response.json(
      { error: (error as Error).message },
      { status: 500 },
    );
  }
}
