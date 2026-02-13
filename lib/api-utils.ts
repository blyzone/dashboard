import { checkRateLimit } from './rate-limit';

export function getRequestId(request: Request) {
  return (
    request.headers.get('x-forwarded-for') ||
    request.headers.get('x-real-ip') ||
    'local'
  );
}

export function enforceRateLimit(
  request: Request,
  keyPrefix: string,
  limit = 120,
) {
  const key = `${keyPrefix}:${getRequestId(request)}`;
  const rate = checkRateLimit(key, limit);

  if (!rate.allowed) {
    return Response.json(
      {
        error: 'Too many requests',
        retryInMs: rate.resetInMs,
      },
      { status: 429 },
    );
  }

  return null;
}

function coerceEpochMs(value: number | string | bigint): number | null {
  if (typeof value === 'bigint') {
    const digits = value.toString().replace('-', '').length;
    if (digits <= 10) return Number(value) * 1000;
    if (digits <= 13) return Number(value);
    if (digits <= 16) return Number(value / 1_000n);
    return Number(value / 1_000_000n);
  }

  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return null;
    const truncated = Math.trunc(value);
    return coerceEpochMs(truncated.toString());
  }

  const trimmed = value.trim();
  if (!trimmed) return null;
  if (!/^-?\d+$/.test(trimmed)) return null;

  try {
    return coerceEpochMs(BigInt(trimmed));
  } catch {
    return null;
  }
}

export function toIsoTimestamp(value: unknown): string | null {
  if (value == null) return null;

  if (value instanceof Date) {
    const timeMs = value.getTime();
    return Number.isFinite(timeMs) ? value.toISOString() : null;
  }

  if (typeof value === 'number' || typeof value === 'bigint') {
    const epochMs = coerceEpochMs(value);
    return epochMs != null && Number.isFinite(epochMs)
      ? new Date(epochMs).toISOString()
      : null;
  }

  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return null;

    const epochMs = coerceEpochMs(trimmed);
    if (epochMs != null && Number.isFinite(epochMs)) {
      return new Date(epochMs).toISOString();
    }

    const parsedMs = Date.parse(trimmed);
    if (Number.isFinite(parsedMs)) {
      return new Date(parsedMs).toISOString();
    }

    if (!trimmed.endsWith('Z')) {
      const utcParsedMs = Date.parse(`${trimmed}Z`);
      if (Number.isFinite(utcParsedMs)) {
        return new Date(utcParsedMs).toISOString();
      }
    }
  }

  return null;
}
