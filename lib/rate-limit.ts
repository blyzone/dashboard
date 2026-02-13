type RateLimitState = {
  count: number;
  start: number;
};

const rateState = new Map<string, RateLimitState>();

export function checkRateLimit(
  key: string,
  limit = 60,
  windowMs = 60_000,
) {
  const now = Date.now();
  const existing = rateState.get(key);

  if (!existing || now - existing.start > windowMs) {
    rateState.set(key, { count: 1, start: now });
    return { allowed: true, remaining: limit - 1, resetInMs: windowMs };
  }

  if (existing.count >= limit) {
    return {
      allowed: false,
      remaining: 0,
      resetInMs: windowMs - (now - existing.start),
    };
  }

  existing.count += 1;
  rateState.set(key, existing);

  return {
    allowed: true,
    remaining: limit - existing.count,
    resetInMs: windowMs - (now - existing.start),
  };
}
