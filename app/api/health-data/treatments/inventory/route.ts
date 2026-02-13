import { queryInflux } from '@/lib/influxdb';
import { enforceRateLimit } from '@/lib/api-utils';
import { parseDateParam } from '@/lib/validators';
import type { TreatmentLog } from '@/lib/types';

export async function GET(request: Request) {
  const rateLimit = enforceRateLimit(request, 'treatments');
  if (rateLimit) return rateLimit;

  const url = new URL(request.url);
  const dateParam = url.searchParams.get('date');

  try {
    if (!dateParam) {
      return Response.json({ error: 'Missing date parameter' }, { status: 400 });
    }
    const date = parseDateParam(dateParam);
    const start = new Date(`${date}T00:00:00Z`);
    const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
    const endIso = end.toISOString();

    // Latest stock snapshot per treatment (as-of date). Used for remaining stock/vial sizing.
    const queryStockByDate = `
      SELECT
        t.time,
        t.treatment_name,
        t.treatment_type,
        t.dosage,
        t.dose_unit,
        t.mg_amount,
        t.vial_mg,
        t.reconstitution_ml,
        t.route,
        t.status,
        t.stock_remaining_mg,
        t.source
      FROM health_treatment_logs t
      JOIN (
        SELECT treatment_name, MAX(time) AS max_time
        FROM health_treatment_logs
        WHERE stock_remaining_mg IS NOT NULL
          AND date <= '${date}'
        GROUP BY treatment_name
      ) latest
      ON t.treatment_name = latest.treatment_name AND t.time = latest.max_time
      ORDER BY t.treatment_name ASC
    `;

    const queryStockByTime = `
      SELECT
        t.time,
        t.treatment_name,
        t.treatment_type,
        t.dosage,
        t.dose_unit,
        t.mg_amount,
        t.vial_mg,
        t.reconstitution_ml,
        t.route,
        t.status,
        t.stock_remaining_mg,
        t.source
      FROM health_treatment_logs t
      JOIN (
        SELECT treatment_name, MAX(time) AS max_time
        FROM health_treatment_logs
        WHERE stock_remaining_mg IS NOT NULL
          AND time < '${endIso}'
        GROUP BY treatment_name
      ) latest
      ON t.treatment_name = latest.treatment_name AND t.time = latest.max_time
      ORDER BY t.treatment_name ASC
    `;

    // Latest log per treatment (as-of date), even when stock isn't tracked. This is used to
    // keep treatments visible on days where you didn't log an administration.
    const queryAnyByDate = `
      SELECT
        t.time,
        t.treatment_name,
        t.treatment_type,
        t.dosage,
        t.dose_unit,
        t.mg_amount,
        t.vial_mg,
        t.reconstitution_ml,
        t.route,
        t.status,
        t.stock_remaining_mg,
        t.source
      FROM health_treatment_logs t
      JOIN (
        SELECT treatment_name, MAX(time) AS max_time
        FROM health_treatment_logs
        WHERE date <= '${date}'
        GROUP BY treatment_name
      ) latest
      ON t.treatment_name = latest.treatment_name AND t.time = latest.max_time
      ORDER BY t.treatment_name ASC
    `;

    const queryAnyByTime = `
      SELECT
        t.time,
        t.treatment_name,
        t.treatment_type,
        t.dosage,
        t.dose_unit,
        t.mg_amount,
        t.vial_mg,
        t.reconstitution_ml,
        t.route,
        t.status,
        t.stock_remaining_mg,
        t.source
      FROM health_treatment_logs t
      JOIN (
        SELECT treatment_name, MAX(time) AS max_time
        FROM health_treatment_logs
        WHERE time < '${endIso}'
        GROUP BY treatment_name
      ) latest
      ON t.treatment_name = latest.treatment_name AND t.time = latest.max_time
      ORDER BY t.treatment_name ASC
    `;

    const [stockRowsByDate, stockRowsByTime, anyRowsByDate, anyRowsByTime] = await Promise.all([
      queryInflux<TreatmentLog>(queryStockByDate),
      queryInflux<TreatmentLog>(queryStockByTime),
      queryInflux<TreatmentLog>(queryAnyByDate),
      queryInflux<TreatmentLog>(queryAnyByTime),
    ]);

    const toLatestByName = (rows: TreatmentLog[]) => {
      const byName = new Map<string, TreatmentLog>();
      for (const row of rows) {
        if (!row.treatment_name) continue;
        const existing = byName.get(row.treatment_name);
        if (!existing) {
          byName.set(row.treatment_name, row);
          continue;
        }
        const existingTime = new Date(existing.time).getTime();
        const nextTime = new Date(row.time).getTime();
        if (Number.isFinite(nextTime) && nextTime > existingTime) {
          byName.set(row.treatment_name, row);
        }
      }
      return byName;
    };

    const anyByName = toLatestByName([...anyRowsByDate, ...anyRowsByTime]);
    const stockByName = toLatestByName([...stockRowsByDate, ...stockRowsByTime]);

    // Merge: base is latest log; overlay stock-specific fields when we have a stock snapshot.
    const mergedByName = new Map<string, TreatmentLog>();
    for (const [name, any] of anyByName.entries()) {
      const stock = stockByName.get(name) ?? null;
      if (!stock) {
        mergedByName.set(name, any);
        continue;
      }
      mergedByName.set(name, {
        ...any,
        stock_remaining_mg: stock.stock_remaining_mg ?? any.stock_remaining_mg ?? null,
        vial_mg: stock.vial_mg ?? any.vial_mg ?? null,
        reconstitution_ml: stock.reconstitution_ml ?? any.reconstitution_ml ?? null,
      });
    }
    for (const [name, stock] of stockByName.entries()) {
      if (mergedByName.has(name)) continue;
      mergedByName.set(name, stock);
    }

    const data = Array.from(mergedByName.values()).sort((a, b) =>
      a.treatment_name.localeCompare(b.treatment_name),
    );

    return Response.json({ data });
  } catch (error) {
    return Response.json(
      { error: (error as Error).message },
      { status: 500 },
    );
  }
}
