interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();
const CONCURRENCY = new Map<string, number>();
const MAX_CONCURRENCY_PER_TOOL = 2;

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSec: number;
}

export function rateLimit(
  key: string,
  opts: { limit: number; windowMs: number },
): RateLimitResult {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || b.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + opts.windowMs });
    return { allowed: true, retryAfterSec: 0 };
  }
  if (b.count >= opts.limit) {
    return { allowed: false, retryAfterSec: Math.ceil((b.resetAt - now) / 1000) };
  }
  b.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

export function tryAcquire(tool: string): boolean {
  const cur = CONCURRENCY.get(tool) ?? 0;
  if (cur >= MAX_CONCURRENCY_PER_TOOL) return false;
  CONCURRENCY.set(tool, cur + 1);
  return true;
}

export function release(tool: string): void {
  const cur = CONCURRENCY.get(tool) ?? 0;
  if (cur <= 1) CONCURRENCY.delete(tool);
  else CONCURRENCY.set(tool, cur - 1);
}

// Periodic cleanup of expired buckets (avoid unbounded growth).
setInterval(() => {
  const now = Date.now();
  for (const [k, b] of buckets) {
    if (b.resetAt <= now) buckets.delete(k);
  }
}, 60_000).unref?.();
