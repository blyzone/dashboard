import { queryInflux } from '@/lib/influxdb';
import { enforceRateLimit } from '@/lib/api-utils';
import { parseDateParam } from '@/lib/validators';
import type { TreatmentProfileSnapshot } from '@/lib/types';

type TreatmentProfilesResponse = {
  peptides: TreatmentProfileSnapshot[];
  medications: TreatmentProfileSnapshot[];
  supplements: TreatmentProfileSnapshot[];
  other: TreatmentProfileSnapshot[];
};

export async function GET(request: Request) {
  const rateLimit = enforceRateLimit(request, 'treatments');
  if (rateLimit) return rateLimit;

  try {
    const url = new URL(request.url);
    const dateParam = url.searchParams.get('date');
    const date = dateParam ? parseDateParam(dateParam) : null;
    const endIso = date ? new Date(`${date}T00:00:00Z`).getTime() + 24 * 60 * 60 * 1000 : null;
    const endIsoString = endIso ? new Date(endIso).toISOString() : null;
    const timeFilter = endIsoString ? `WHERE time < '${endIsoString}'` : '';
    const logTimeFilter = endIsoString ? `WHERE time < '${endIsoString}'` : '';

    // Latest snapshot per (treatment_name, status) as-of date (if provided).
    const query = `
      SELECT
        t.time,
        t.treatment_name,
        t.treatment_type,
        t.display_name,
        t.status,
        t.source,
        t.user_id,
        logs.last_log_time,
        t.dry_vials_count,
        t.dry_total_mg,
        t.vial_mg,
        t.reconstitution_ml,
        t.syringe_units_per_ml,
        t.remaining_mg,
        t.is_reconstituted,
        t.reconstitution_date,
        t.expiration_date
      FROM health_treatment_profiles t
      JOIN (
        SELECT treatment_name, status, MAX(time) AS max_time
        FROM health_treatment_profiles
        ${timeFilter}
        GROUP BY treatment_name, status
      ) latest
      ON t.treatment_name = latest.treatment_name
        AND COALESCE(t.status, '') = COALESCE(latest.status, '')
        AND t.time = latest.max_time
      LEFT JOIN (
        SELECT treatment_name, MAX(time) AS last_log_time
        FROM health_treatment_logs
        ${logTimeFilter}
        GROUP BY treatment_name
      ) logs
      ON t.treatment_name = logs.treatment_name
      ORDER BY t.treatment_type, t.treatment_name, t.status
    `;

    const rows = await queryInflux<TreatmentProfileSnapshot>(query);

    const profiles: TreatmentProfilesResponse = {
      peptides: [],
      medications: [],
      supplements: [],
      other: [],
    };

    for (const row of rows) {
      const bucket =
        row.treatment_type === 'peptides'
          ? 'peptides'
          : row.treatment_type === 'medications'
            ? 'medications'
            : row.treatment_type === 'supplements'
              ? 'supplements'
              : 'other';
      profiles[bucket].push(row);
    }

    return Response.json({ data: profiles });
  } catch (error) {
    return Response.json({ error: (error as Error).message }, { status: 500 });
  }
}
