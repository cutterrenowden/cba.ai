/**
 * Fixed-window in-memory rate limiting — appropriate for the current
 * single-instance deployment (state is per-process; revisit with Redis only
 * if the app ever scales out).
 */

export interface RateLimitStatus {
  limited: boolean;
  retryAfterSeconds: number;
}

interface Bucket {
  windowStart: number;
  count: number;
}

const PRUNE_THRESHOLD = 10_000;

export class FixedWindowRateLimiter {
  private buckets = new Map<string, Bucket>();

  constructor(
    private readonly maxEvents: number,
    private readonly windowMs: number,
  ) {}

  /** Whether the key is currently over the limit. Does not record an event. */
  status(key: string, now: number = Date.now()): RateLimitStatus {
    const bucket = this.buckets.get(key);
    if (!bucket || now - bucket.windowStart >= this.windowMs) {
      return { limited: false, retryAfterSeconds: 0 };
    }
    if (bucket.count < this.maxEvents) {
      return { limited: false, retryAfterSeconds: 0 };
    }
    const retryAfterMs = bucket.windowStart + this.windowMs - now;
    return {
      limited: true,
      retryAfterSeconds: Math.max(1, Math.ceil(retryAfterMs / 1000)),
    };
  }

  /** Records one event (e.g. a failed login attempt) against the key. */
  record(key: string, now: number = Date.now()): void {
    this.pruneIfNeeded(now);
    const bucket = this.buckets.get(key);
    if (!bucket || now - bucket.windowStart >= this.windowMs) {
      this.buckets.set(key, { windowStart: now, count: 1 });
      return;
    }
    bucket.count += 1;
  }

  /** Clears the key (e.g. after a successful login). */
  reset(key: string): void {
    this.buckets.delete(key);
  }

  private pruneIfNeeded(now: number): void {
    if (this.buckets.size < PRUNE_THRESHOLD) return;
    for (const [key, bucket] of this.buckets) {
      if (now - bucket.windowStart >= this.windowMs) {
        this.buckets.delete(key);
      }
    }
  }
}

/** Login brute-force protection: 10 failed attempts per 5 minutes per key. */
export const loginRateLimiter = new FixedWindowRateLimiter(10, 5 * 60 * 1000);

/** Rate-limit key: client IP (first x-forwarded-for hop) + normalized email. */
export function loginRateLimitKey(request: Request, email: string): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim() || "unknown";
  return `${ip}:${email.trim().toLowerCase()}`;
}
