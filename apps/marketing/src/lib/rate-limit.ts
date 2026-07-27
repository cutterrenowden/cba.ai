/**
 * Fixed-window in-memory rate limiting - appropriate for the current
 * single-instance deployment (state is per-process; revisit with Redis only
 * if the app ever scales out).
 *
 * Mirrors apps/client/src/lib/rate-limit.ts.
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

  /** Records one event against the key. */
  record(key: string, now: number = Date.now()): void {
    this.pruneIfNeeded(now);
    const bucket = this.buckets.get(key);
    if (!bucket || now - bucket.windowStart >= this.windowMs) {
      this.buckets.set(key, { windowStart: now, count: 1 });
      return;
    }
    bucket.count += 1;
  }

  /** Clears the key. */
  reset(key: string): void {
    this.buckets.delete(key);
  }

  /** Clears all state (used by tests). */
  clear(): void {
    this.buckets.clear();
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

/** Demo-request abuse protection: 5 submissions per 10 minutes per IP. */
export const demoRequestIpRateLimiter = new FixedWindowRateLimiter(
  5,
  10 * 60 * 1000,
);

/** Duplicate protection: 3 submissions per hour per requester email. */
export const demoRequestEmailRateLimiter = new FixedWindowRateLimiter(
  3,
  60 * 60 * 1000,
);

/**
 * Client IP for rate-limit keys.
 *
 * Prefers `x-real-ip`: on Railway and Vercel the edge proxy always sets and
 * OVERWRITES this header with the connecting client's IP (client-supplied
 * values never reach the app), making it the platform-recommended single
 * source of truth. Railway's x-forwarded-for semantics have changed across
 * routing-infrastructure updates, so it is only a fallback here.
 *
 * Fallback uses the RIGHTMOST x-forwarded-for hop: with append semantics
 * that entry comes from our own reverse proxy's actual TCP peer and cannot
 * be forged by the client (client-sent hops sit to the LEFT of it).
 *
 * Deployment assumption: the app is only reachable through a proxy that
 * controls x-real-ip. If self-hosting without one, this key is best-effort
 * only - the per-email limiter and reCAPTCHA still apply regardless.
 */
export function clientIpFromRequest(request: Request): string {
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  const forwarded = request.headers.get("x-forwarded-for");
  const hops =
    forwarded?.split(",").map((hop) => hop.trim()).filter(Boolean) ?? [];
  return hops[hops.length - 1] || "unknown";
}
