import { queryInflux } from '@/lib/influxdb';
import { enforceRateLimit } from '@/lib/api-utils';
import { parseDateParam } from '@/lib/validators';
import type { TemperaturePoint } from '@/lib/types';

// Define the raw data type from InfluxDB (with numeric timestamps)
type RawTemperaturePoint = {
  time: number;  // InfluxDB returns timestamps as numbers
  nightly_relative_temperature: number;
  date: string;
};

export async function GET(
  request: Request,
  { params }: { params: { date: string } },
) {
  const rateLimit = enforceRateLimit(request, 'temperature');
  if (rateLimit) return rateLimit;

  try {
    const date = parseDateParam(params.date);
    const query = `
      SELECT time, nightly_relative_temperature, date
      FROM fitbit_temperature_skin
      WHERE date = '${date}'
      ORDER BY time ASC
    `;

    const rawData = await queryInflux<RawTemperaturePoint>(query);
    
    // Convert numeric timestamps to ISO strings to match TemperaturePoint type
    const data: TemperaturePoint[] = rawData.map(point => ({
      time: new Date(point.time).toISOString(),
      nightly_relative_temperature: point.nightly_relative_temperature,
      date: point.date
    }));

    return Response.json({ data });
  } catch (error) {
    return Response.json(
      { error: (error as Error).message },
      { status: 500 },
    );
  }
}
