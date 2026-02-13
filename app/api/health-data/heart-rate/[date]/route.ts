import { queryInflux } from '@/lib/influxdb';
import { enforceRateLimit } from '@/lib/api-utils';
import { parseDateParam } from '@/lib/validators';
import type { HeartRatePoint } from '@/lib/types';

// Define the raw data type from InfluxDB (with numeric timestamps)
type RawHeartRatePoint = {
  time: number;  // InfluxDB returns timestamps as numbers
  heart_rate: number;
};

export async function GET(
  request: Request,
  { params }: { params: { date: string } },
) {
  const rateLimit = enforceRateLimit(request, 'heart-rate');
  if (rateLimit) return rateLimit;

  try {
    const date = parseDateParam(params.date);
    const query = `
      SELECT time, heart_rate
      FROM fitbit_heart_intraday
      WHERE date = '${date}'
      ORDER BY time ASC
    `;

    const rawData = await queryInflux<RawHeartRatePoint>(query);
    
    // Convert numeric timestamps to ISO strings to match HeartRatePoint type
    const data: HeartRatePoint[] = rawData.map(point => ({
      time: new Date(point.time).toISOString(),
      heart_rate: point.heart_rate
    }));

    return Response.json({ data });
  } catch (error) {
    return Response.json(
      { error: (error as Error).message },
      { status: 500 },
    );
  }
}
