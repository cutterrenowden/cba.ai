import type { Provenance } from "@cba/api";
import type { ReviewStatus } from "@cba/api";
import type { PricingStatus } from "@cba/pricing";
import {
  analysisLifecycleStatus,
  type LifecycleTone,
} from "@/lib/analysis-lifecycle";
import { PRICING_STATUS_COPY } from "@/lib/pricing-status-copy";
import { AlertIcon, CheckCircleIcon, DotIcon } from "./icons";

/**
 * Same confidence thresholds as @cba/ui's original ConfidenceBadge, styled
 * black/gold/rose. Rose is used only for the lowest ("Insufficient") band,
 * always paired with the text label - never color alone.
 *
 * `label` disambiguates the two confidence measures the product carries
 * (audit BL-11): analysis-level "Overall confidence" (0.4 x inputs
 * completeness + 0.6 x plan confidence) vs per-scenario "Plan confidence".
 * Callers must pass the measure they are showing.
 */
export function ConfidenceBadge({
  value,
  label = "Confidence",
}: {
  value: number;
  label?: string;
}) {
  const band =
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
      {label} {value.toFixed(2)} ({band})
    </span>
  );
}

const LIFECYCLE_TONE_CLASS: Record<LifecycleTone, string> = {
  pending: "border-gold/60 text-gold",
  positive: "border-outline-variant text-on-surface",
  rejected: "border-rose/60 text-rose",
  neutral: "border-outline-variant text-on-surface-variant",
};

/**
 * The single derived lifecycle status for an analysis (audit BL-07):
 * Draft-through-decision state in one chip, so "Review required" and
 * "Approved" can never render side by side for the same row.
 */
export function AnalysisLifecycleChip({
  status,
  reviewStatus,
}: {
  status: string;
  reviewStatus: string;
}) {
  const derived = analysisLifecycleStatus(status, reviewStatus);
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-plan-xl border px-2.5 py-1 font-plan-sans text-body-sm ${LIFECYCLE_TONE_CLASS[derived.tone]}`}
    >
      {derived.tone === "rejected" ? (
        <AlertIcon className="h-3.5 w-3.5" />
      ) : derived.tone === "positive" ? (
        <CheckCircleIcon className="h-3.5 w-3.5 text-gold" />
      ) : (
        <DotIcon className="h-2 w-2" />
      )}
      {derived.label}
    </span>
  );
}

// One name for the undecided state everywhere (audit 10-adversarial-qa-
// v1-02 / 09v-n3): the analyses list, detail header, and dashboard say
// "Awaiting review" (analysis-lifecycle.ts), so this chip does too.
const REVIEW_STATUS_LABEL: Record<ReviewStatus, string> = {
  not_required: "Not required",
  pending: "Awaiting review",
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
