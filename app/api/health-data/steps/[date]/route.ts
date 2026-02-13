import { queryInflux } from '@/lib/influxdb';
import { enforceRateLimit } from '@/lib/api-utils';
import { parseDateParam } from '@/lib/validators';
import type { StepsPoint } from '@/lib/types';

// Define the raw data type from InfluxDB (with numeric timestamps)
type RawStepsPoint = {
  time: number;  // InfluxDB returns timestamps as numbers
  steps: number;
  activeValue: number | null;
  lowValue: number | null;
  cumulative_active: number;
};

export async function GET(
  request: Request,
  { params }: { params: { date: string } },
) {
  const rateLimit = enforceRateLimit(request, 'steps');
  if (rateLimit) return rateLimit;

  try {
    const date = parseDateParam(params.date);
    const query = `
      SELECT
        time,
        steps,
        CASE WHEN steps >= 60 THEN steps ELSE NULL END AS activeValue,
        CASE WHEN steps < 60 THEN steps ELSE NULL END AS lowValue,
        SUM(CASE WHEN steps >= 60 THEN steps ELSE 0 END) OVER (ORDER BY time) AS cumulative_active
      FROM fitbit_steps_intraday
      WHERE date = '${date}'
      ORDER BY time ASC
    `;

    const rawData = await queryInflux<RawStepsPoint>(query);
    
    // Convert numeric timestamps to ISO strings to match StepsPoint type
    const data: StepsPoint[] = rawData.map(point => ({
      time: new Date(point.time).toISOString(),
      steps: point.steps,
      activeValue: point.activeValue,
      lowValue: point.lowValue,
      cumulative_active: point.cumulative_active
    }));

    return Response.json({ data });
  } catch (error) {
    return Response.json(
      { error: (error as Error).message },
      { status: 500 },
    );
  }
}
