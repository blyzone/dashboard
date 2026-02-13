import { InfluxDBClient } from '@influxdata/influxdb3-client';

type InfluxClientLike = {
  query: (query: string) => Promise<unknown>;
  write?: (lines: string) => Promise<unknown>;
};

let cachedClient: InfluxClientLike | null = null;
const DEFAULT_QUERY_TIMEOUT_MS = 12_000;

function getEnvValue(key: string) {
  return process.env[key]?.trim();
}

function normalizeDatabaseName(name: string) {
  // We have seen both `Health_data` and `health_data` floating around.
  // InfluxDB database names are case-sensitive, and the dashboard expects
  // the active dataset to live in `health_data`.
  if (name.trim().toLowerCase() === 'health_data') return 'health_data';
  return name.trim();
}

function getInfluxQueryTimeoutMs() {
  const timeoutMsRaw = getEnvValue('INFLUXDB_QUERY_TIMEOUT_MS');
  if (timeoutMsRaw) {
    const parsed = Number(timeoutMsRaw);
    if (Number.isFinite(parsed) && parsed > 0) {
      return Math.trunc(parsed);
    }
  }

  const timeoutSecondsRaw = getEnvValue('INFLUXDB_TIMEOUT_SECONDS');
  if (timeoutSecondsRaw) {
    const parsed = Number(timeoutSecondsRaw);
    if (Number.isFinite(parsed) && parsed > 0) {
      return Math.trunc(parsed * 1000);
    }
  }

  return DEFAULT_QUERY_TIMEOUT_MS;
}

async function withTimeout<T>(
  operation: () => Promise<T>,
  timeoutMs: number,
  label: string,
): Promise<T> {
  let timeoutId: ReturnType<typeof setTimeout> | null = null;

  return new Promise<T>((resolve, reject) => {
    timeoutId = setTimeout(() => {
      reject(new Error(`${label} timed out after ${timeoutMs}ms`));
    }, timeoutMs);

    operation()
      .then((result) => resolve(result))
      .catch((error) => reject(error))
      .finally(() => {
        if (timeoutId) clearTimeout(timeoutId);
      });
  });
}

function normalizeInfluxValue(value: unknown): unknown {
  if (typeof value === 'bigint') {
    const asNumber = Number(value);
    return Number.isSafeInteger(asNumber) ? asNumber : value.toString();
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  if (Array.isArray(value)) {
    return value.map((item) => normalizeInfluxValue(item));
  }

  if (value && typeof value === 'object') {
    const record: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value)) {
      record[key] = normalizeInfluxValue(entry);
    }
    return record;
  }

  return value;
}

function normalizeInfluxRow<T>(row: T): T {
  return normalizeInfluxValue(row) as T;
}

export function getInfluxClient(): InfluxClientLike {
  if (cachedClient) return cachedClient;

  const host = getEnvValue('INFLUXDB_HOST');
  const token =
    getEnvValue('INFLUXDB_TOKEN') || getEnvValue('INFLUXDB_V3_ACCESS_TOKEN');
  const databaseRaw = getEnvValue('INFLUXDB_DATABASE');
  const database = databaseRaw ? normalizeDatabaseName(databaseRaw) : databaseRaw;

  if (!host || !token || !database) {
    throw new Error('Missing InfluxDB environment configuration.');
  }

  cachedClient = new InfluxDBClient({
    host,
    token,
    database,
  }) as unknown as InfluxClientLike;

  return cachedClient;
}

export async function queryInflux<T>(query: string): Promise<T[]> {
  const client = getInfluxClient();
  const timeoutMs = getInfluxQueryTimeoutMs();

  return withTimeout(async () => {
    const result = await client.query(query);

    if (result && typeof result === 'object' && Symbol.asyncIterator in result) {
      const rows: T[] = [];
      for await (const row of result as AsyncIterable<T>) {
        rows.push(normalizeInfluxRow(row));
      }
      return rows;
    }

    if (Array.isArray(result)) {
      return result.map((row) => normalizeInfluxRow(row as T));
    }

    if (result && typeof result === 'object' && 'rows' in result) {
      const rows = (result as { rows: T[] }).rows;
      return Array.isArray(rows)
        ? rows.map((row) => normalizeInfluxRow(row))
        : [];
    }

    return [];
  }, timeoutMs, 'InfluxDB query');
}

export async function writeInflux(lines: string) {
  const client = getInfluxClient();

  if (typeof client.write !== 'function') {
    throw new Error('InfluxDB client does not support writes.');
  }

  return client.write(lines);
}
