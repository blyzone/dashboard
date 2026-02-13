import { queryInflux } from '@/lib/influxdb';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type DeviceRow = {
  device_id?: string;
  device_version?: string;
  device_type?: string;
  battery?: string;
  battery_level?: number | string;
  last_sync_time?: string;
  time?: string;
};

function normalizeDevice(row?: DeviceRow | null) {
  if (!row) return null;
  const batteryLevelRaw = row.battery_level;
  const batteryLevel = batteryLevelRaw == null ? null : Number(batteryLevelRaw);
  return {
    deviceId: row.device_id ?? null,
    deviceVersion: row.device_version ?? null,
    deviceType: row.device_type ?? null,
    battery: row.battery ?? null,
    batteryLevel: Number.isFinite(batteryLevel) ? batteryLevel : null,
    lastSyncTime: row.last_sync_time ?? null,
    time: row.time ?? null,
  };
}

export async function GET() {
  const charge6Rows = await queryInflux<DeviceRow>(
    "SELECT * FROM fitbit_devices WHERE device_version = 'Charge 6' ORDER BY time DESC LIMIT 1",
  );

  const mobileTrackRows = await queryInflux<DeviceRow>(
    "SELECT * FROM fitbit_devices WHERE device_version = 'MobileTrack' ORDER BY time DESC LIMIT 1",
  );

  const charge6 = normalizeDevice(charge6Rows[0] ?? null);
  const mobileTrack = normalizeDevice(mobileTrackRows[0] ?? null);

  return Response.json({ charge6, mobileTrack });
}
