/**
 * Fixed-window in-memory rate limiting - appropriate for the current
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

/** Login brute-force protection: 10 failed attempts per 5 minutes per ip:email. */
export const loginRateLimiter = new FixedWindowRateLimiter(10, 5 * 60 * 1000);

/**
 * Per-IP aggregate login throttle: 50 attempts per 5 minutes per IP,
 * regardless of which account is targeted. The ip:email limiter above gives
 * each account a fresh budget, so on its own it does not stop password
 * SPRAYING (one guess against many accounts from one IP). This bucket does.
 */
export const loginIpRateLimiter = new FixedWindowRateLimiter(50, 5 * 60 * 1000);

/**
 * Password-reset request throttle: 5 per 15 minutes per key. Lower than the
 * login limit because each accepted request sends an email, so the abuse to
 * prevent is using a stranger's inbox as a mail relay.
 */
export const passwordResetRateLimiter = new FixedWindowRateLimiter(
  5,
  15 * 60 * 1000,
);

/** Invitation acceptance throttle: guards token guessing. */
export const invitationRateLimiter = new FixedWindowRateLimiter(
  10,
  15 * 60 * 1000,
);

/**
 * Invitation sending throttle: 20 per hour per admin. Sending is already
 * restricted to admins, so this is not an anti-abuse control against
 * outsiders - it caps how much mail one compromised or mistaken admin
 * account can emit from our sending domain before someone notices.
 */
export const invitationSendRateLimiter = new FixedWindowRateLimiter(
  20,
  60 * 60 * 1000,
);

/**
 * Client IP from proxy headers.
 *
 * Prefers `x-real-ip`: on Railway/Vercel the edge proxy sets and OVERWRITES
 * this header with the connecting client's IP (client-supplied values never
 * reach the app), making it the platform-recommended single source of truth.
 * This mirrors the marketing app (apps/marketing/src/lib/rate-limit.ts) so
 * both apps key rate limits the same way; the previous rightmost-XFF-only
 * approach here collapsed every request into a shared "unknown" bucket when
 * XFF was absent.
 *
 * Fallback uses the RIGHTMOST x-forwarded-for hop: with append semantics that
 * entry is our own reverse proxy's actual TCP peer and cannot be forged by the
 * client (client-sent hops sit to the LEFT of it).
 *
 * Deployment assumption: the app is only reachable through a proxy that
 * controls these headers. Rate-limit keys are best-effort abuse mitigation,
 * not an authorization boundary.
 */
/** Minimal shape shared by `Headers` and next/headers' `ReadonlyHeaders`. */
export interface HeaderLookup {
  get(name: string): string | null;
}

export function clientIpFromHeaders(headers: HeaderLookup): string {
  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  const forwarded = headers.get("x-forwarded-for");
  const hops = forwarded?.split(",").map((hop) => hop.trim()).filter(Boolean) ?? [];
  return hops[hops.length - 1] || "unknown";
}

/** Per-IP rate-limit key (account-independent), for the spray limiter. */
export function loginIpRateLimitKey(request: Request): string {
  return clientIpFromHeaders(request.headers);
}

/** Rate-limit key: client IP + normalized email. */
export function loginRateLimitKey(request: Request, email: string): string {
  return `${clientIpFromHeaders(request.headers)}:${email.trim().toLowerCase()}`;
}

/** Rate-limit key for password resets, keyed off a server-action header set. */
export function resetRateLimitKey(headers: HeaderLookup, email: string): string {
  return `${clientIpFromHeaders(headers)}:${email.trim().toLowerCase()}`;
}

/** Rate-limit key for invitation acceptance, which has no email to key on. */
export function invitationRateLimitKey(headers: HeaderLookup): string {
  return clientIpFromHeaders(headers);
}
