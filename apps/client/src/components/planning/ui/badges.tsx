import type { Provenance } from "@cba/api";
import type { ReviewStatus } from "@cba/api";
import type { PricingStatus } from "@cba/pricing";
import { PRICING_STATUS_COPY } from "@/lib/pricing-status-copy";
import { AlertIcon, CheckCircleIcon, DotIcon } from "./icons";

/**
 * Same confidence thresholds as @cba/ui's original ConfidenceBadge, styled
 * black/gold/rose. Rose is used only for the lowest ("Insufficient") band,
 * always paired with the text label - never color alone.
 */
export function ConfidenceBadge({ value }: { value: number }) {
  const label =
    value >= 0.85
      ? "Strong"
      : value >= 0.7
        ? "Moderate"
        : value >= 0.5
          ? "Low"
          : "Insufficient";
  const isLow = value < 0.5;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-plan-xl border px-2.5 py-1 font-plan-sans text-body-sm ${
        isLow
          ? "border-rose/60 text-rose"
          : "border-outline-variant text-on-surface"
      }`}
    >
      {isLow ? <AlertIcon className="h-3.5 w-3.5" /> : <DotIcon className="h-2 w-2 text-gold" />}
      Confidence {value.toFixed(2)} ({label})
    </span>
  );
}

const REVIEW_STATUS_LABEL: Record<ReviewStatus, string> = {
  not_required: "Not required",
  pending: "Pending review",
  approved: "Approved",
  rejected: "Rejected",
  overridden: "Overridden",
  info_requested: "Info requested",
};

/**
 * Styled per @cba/contracts ReviewStatus: gold for pending/info_requested
 * (attention needed), neutral for approved/overridden/not_required, rose
 * for rejected. Text label is always present regardless of color.
 */
export function ReviewStatusChip({ status }: { status: ReviewStatus }) {
  const isRejected = status === "rejected";
  const needsAttention = status === "pending" || status === "info_requested";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-plan-xl border px-2.5 py-1 font-plan-sans text-body-sm ${
        isRejected
          ? "border-rose/60 text-rose"
          : needsAttention
            ? "border-gold/60 text-gold"
            : "border-outline-variant text-on-surface-variant"
      }`}
    >
      {isRejected ? (
        <AlertIcon className="h-3.5 w-3.5" />
      ) : status === "approved" ? (
        <CheckCircleIcon className="h-3.5 w-3.5" />
      ) : (
        <DotIcon className="h-2 w-2" />
      )}
      {REVIEW_STATUS_LABEL[status]}
    </span>
  );
}

const PROVENANCE_LABEL: Record<Provenance, string> = {
  company_provided: "Company provided",
  integration_imported: "Imported",
  historical_measurement: "Historical",
  configured_assumption: "Assumption",
  llm_inferred: "AI inferred",
  calculated: "Calculated",
};

/** Small pill chip labeling where a fact/assumption came from. */
export function ProvenanceChip({ source }: { source: Provenance }) {
  return (
    <span className="inline-flex items-center rounded-plan-xl border border-outline-variant px-2 py-0.5 font-plan-sans text-label-caps uppercase tracking-widest text-on-surface-variant">
      {PROVENANCE_LABEL[source]}
    </span>
  );
}

/**
 * Pricing freshness label. The caller derives `status` from the shared
 * interpretation in `lib/pricing-freshness.ts`, so the four states stay
 * mutually exclusive and the dashboard and analysis page always agree.
 */
export function PricingFreshnessBadge({ status }: { status: PricingStatus }) {
  const copy = PRICING_STATUS_COPY[status];

  if (status === "current") {
    return (
      <span className="inline-flex items-center gap-1.5 font-plan-sans text-body-sm text-on-surface-variant">
        <DotIcon className="h-2 w-2 text-gold" />
        {copy.title}
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-plan-sans text-body-sm ${
        copy.severity === "critical" ? "text-rose" : "text-gold"
      }`}
    >
      <AlertIcon className="h-3.5 w-3.5" />
      {copy.title}
    </span>
  );
}
