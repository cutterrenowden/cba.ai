import type { PricingStatus } from "@cba/pricing";

/**
 * User-facing wording for each pricing state, kept free of runtime imports so
 * the client-side notice and the server-rendered overview can share it.
 *
 * Action labels describe what the app can actually do. There is no endpoint
 * that triggers the weekly pricing agent, so the overdue action re-checks the
 * authoritative response rather than claiming to force a refresh; `Retry`
 * genuinely re-attempts a pricing load that did not succeed.
 */
export type PricingStatusCopy = {
  title: string;
  description: string;
  /** Absent for `current`, which is shown quietly and needs no action. */
  action?: string;
  /** Label shown while the action is in flight. */
  pendingAction?: string;
  needsAttention: boolean;
  severity: "none" | "warning" | "critical";
};

export const PRICING_CHECK_ERROR =
  "The pricing check failed — the pricing data could not be re-read. Try again.";

/**
 * Honest outcome for a completed check that found no newer snapshot
 * (audit BL-19): the check itself succeeded, so it must not be reported
 * as a failure, and the user learns exactly which snapshot estimates
 * still use.
 */
export function pricingCheckNoNewerMessage(fetchedAt: string | null): string {
  const formatted = fetchedAt ? formatPricingDate(fetchedAt) : null;
  return formatted
    ? `Checked — no newer pricing has completed. Estimates still use the ${formatted} snapshot.`
    : "Checked — no newer pricing has completed. Estimates still use the last loaded snapshot.";
}

/**
 * Humanized snapshot freshness, e.g. "fetched Jul 10, 2026 — 19 days ago"
 * (audit BL-19: no raw ISO timestamps on product surfaces). Day age is
 * computed in UTC to match the snapshot's recorded instant.
 */
export function pricingSnapshotAge(fetchedAt: string, now: Date = new Date()): string | null {
  const formatted = formatPricingDate(fetchedAt);
  const parsed = Date.parse(fetchedAt);
  if (!formatted || Number.isNaN(parsed)) return null;
  const days = Math.max(0, Math.floor((now.getTime() - parsed) / 86_400_000));
  const age = days === 0 ? "today" : days === 1 ? "1 day ago" : `${days} days ago`;
  return `fetched ${formatted} — ${age}`;
}

export const PRICING_STATUS_COPY: Record<PricingStatus, PricingStatusCopy> = {
  current: {
    title: "Pricing current",
    description: "Cost estimates are using the latest available model pricing.",
    needsAttention: false,
    severity: "none",
  },
  overdue: {
    title: "Pricing update overdue",
    description:
      "The scheduled pricing update has not completed. Refresh before relying on final cost estimates.",
    action: "Check for updates",
    pendingAction: "Checking\u2026",
    needsAttention: true,
    severity: "warning",
  },
  failed: {
    title: "Pricing update failed",
    description:
      "The latest pricing update could not be completed. Existing estimates may use older model pricing.",
    action: "Retry",
    pendingAction: "Retrying\u2026",
    needsAttention: true,
    severity: "critical",
  },
  unavailable: {
    title: "Pricing data unavailable",
    description: "Model pricing could not be loaded. Cost estimates may be incomplete.",
    action: "Retry",
    pendingAction: "Retrying\u2026",
    needsAttention: true,
    severity: "critical",
  },
};

/** Supporting line for the `current` state, naming the confirmed update date. */
export function pricingCurrentDescription(fetchedAt: string | null): string {
  if (!fetchedAt) return PRICING_STATUS_COPY.current.description;
  const formatted = formatPricingDate(fetchedAt);
  return formatted
    ? `Model pricing was updated ${formatted}.`
    : PRICING_STATUS_COPY.current.description;
}

function formatPricingDate(iso: string): string | null {
  const parsed = Date.parse(iso);
  if (Number.isNaN(parsed)) return null;
  try {
    // The pricing job records a UTC instant; formatting in UTC keeps the
    // server and client renders identical.
    return new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" }).format(
      new Date(parsed),
    );
  } catch {
    return null;
  }
}
