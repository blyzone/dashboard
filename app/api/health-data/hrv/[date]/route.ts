import { queryInflux } from '@/lib/influxdb';
import { enforceRateLimit, toIsoTimestamp } from '@/lib/api-utils';
import { parseDateParam } from '@/lib/validators';
import type { HrvIntradayPoint, HrvSummary } from '@/lib/types';

// Define the raw data types from InfluxDB (with numeric timestamps)
type RawHrvSummary = {
  time: unknown;
  rmssd_nightly: number;
  rmssd_count: number;
  date: string;
};

type RawHrvIntradayPoint = {
  time: unknown;
  rmssd: number;
  coverage: number;
  hf_power: number;
  lf_power: number;
  date: string;
};

export async function GET(
  request: Request,
  { params }: { params: { date: string } },
) {
  const rateLimit = enforceRateLimit(request, 'hrv');
  if (rateLimit) return rateLimit;

  try {
    const date = parseDateParam(params.date);

    const summaryQuery = `
      SELECT time, rmssd_nightly, rmssd_count, date
      FROM fitbit_hrv_summary
      WHERE date = '${date}'
      ORDER BY time DESC
      LIMIT 1
    `;

    const intradayQuery = `
      SELECT time, rmssd, coverage, hf_power, lf_power, date
      FROM fitbit_hrv_intraday
      WHERE date = '${date}'
      ORDER BY time ASC
    `;

    const [rawSummaryRows, rawIntraday] = await Promise.all([
      queryInflux<RawHrvSummary>(summaryQuery),
      queryInflux<RawHrvIntradayPoint>(intradayQuery),
    ]);

    // Convert numeric timestamps to ISO strings to match expected types
    const summary: HrvSummary | null = (() => {
      const row = rawSummaryRows[0];
      if (!row) return null;
      const isoTime = toIsoTimestamp(row.time);
      if (!isoTime) return null;
      return {
        time: isoTime,
        rmssd_nightly: row.rmssd_nightly,
        rmssd_count: row.rmssd_count,
        date: row.date,
      };
    })();

    const intraday: HrvIntradayPoint[] = rawIntraday
      .map((point) => {
        const isoTime = toIsoTimestamp(point.time);
        if (!isoTime) return null;
        return {
          time: isoTime,
          rmssd: point.rmssd,
          coverage: point.coverage,
          hf_power: point.hf_power,
          lf_power: point.lf_power,
          date: point.date,
        };
      })
      .filter((point): point is HrvIntradayPoint => point != null);

    return Response.json({ summary, intraday });
  } catch (error) {
    return Response.json(
      { error: (error as Error).message },
      { status: 500 },
    );
  }
}
