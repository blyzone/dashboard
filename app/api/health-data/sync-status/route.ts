import { queryInflux } from '@/lib/influxdb';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type SyncRow = {
  time?: string;
  group?: string;
  trigger?: string;
  points?: number | string;
  success?: boolean | string;
  date?: string;
};

function normalizeSync(row?: SyncRow | null) {
  if (!row) return null;
  const pointsRaw = row.points;
  const points = pointsRaw == null ? null : Number(pointsRaw);
  return {
    lastSyncTime: row.time ?? null,
    group: row.group ?? null,
    trigger: row.trigger ?? null,
    points: Number.isFinite(points) ? points : null,
    date: row.date ?? null,
    success: row.success ?? null,
  };
}

export async function GET() {
  const rows = await queryInflux<SyncRow>(
    "SELECT * FROM fitbit_sync_events WHERE success = true ORDER BY time DESC LIMIT 1",
  );

  const sync = normalizeSync(rows[0] ?? null);

  return Response.json({ sync });
}
