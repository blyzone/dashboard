import { queryInflux } from '@/lib/influxdb';
import { enforceRateLimit, toIsoTimestamp } from '@/lib/api-utils';
import { parseDateParam } from '@/lib/validators';
import type { Spo2Point } from '@/lib/types';

// Define the raw data type from InfluxDB (with numeric timestamps)
type RawSpo2Point = {
  time: unknown;
  spo2_percentage: number;
  date: string;
};

export async function GET(
  request: Request,
  { params }: { params: { date: string } },
) {
  const rateLimit = enforceRateLimit(request, 'spo2');
  if (rateLimit) return rateLimit;

  try {
    const date = parseDateParam(params.date);
    const query = `
      SELECT time, spo2_percentage, date
      FROM fitbit_spo2_intraday
      WHERE date = '${date}'
      ORDER BY time ASC
    `;

    const rawData = await queryInflux<RawSpo2Point>(query);
    
    // Convert numeric timestamps to ISO strings to match Spo2Point type
    const data: Spo2Point[] = rawData
      .map((point) => {
        const isoTime = toIsoTimestamp(point.time);
        if (!isoTime) return null;
        return {
          time: isoTime,
          spo2_percentage: point.spo2_percentage,
          date: point.date,
        };
      })
      .filter((point): point is Spo2Point => point != null);

    return Response.json({ data });
  } catch (error) {
    return Response.json(
      { error: (error as Error).message },
      { status: 500 },
    );
  }
}
