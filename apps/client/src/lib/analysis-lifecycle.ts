import type { AnalysisResponse, ReviewStatus } from "@cba/contracts";

/**
 * One user-facing lifecycle status per analysis (audit BL-07).
 *
 * The backend stores two orthogonal facts: the run status ("complete" /
 * "review_required" / "failed") and the review decision state. Showing both
 * raw values side by side produced contradictions ("Review required" next
 * to "Approved"). This module derives the single status users see; the
 * underlying values are unchanged and still drive the export gate.
 * "Review-gated" remains available as *explanatory* copy, never as a status
 * value beside "Approved".
 */
export type LifecycleTone = "pending" | "positive" | "rejected" | "neutral";

export interface LifecycleStatus {
  label: string;
  tone: LifecycleTone;
}

export function analysisLifecycleStatus(
  status: AnalysisResponse["status"] | string,
  reviewStatus: ReviewStatus | string,
): LifecycleStatus {
  if (status === "running") {
    return { label: "Analyzing…", tone: "pending" };
  }
  if (status === "error") {
    return { label: "Interrupted — retry available", tone: "rejected" };
  }
  if (status === "failed") {
    // Engine outcome "nothing plannable" (hard constraints / empty input) —
    // distinct from a technical error, and no longer used for ordinary
    // budget/deadline overages (those keep near-feasible candidates).
    return { label: "No plan possible", tone: "rejected" };
  }
  switch (reviewStatus) {
    case "approved":
      return { label: "Approved", tone: "positive" };
    case "overridden":
      return { label: "Overridden", tone: "positive" };
    case "rejected":
      return { label: "Rejected", tone: "rejected" };
    case "info_requested":
      return { label: "Awaiting review — info requested", tone: "pending" };
    case "pending":
      return { label: "Awaiting review", tone: "pending" };
    case "not_required":
      return { label: "Complete", tone: "neutral" };
    default:
      return { label: String(reviewStatus).replaceAll("_", " "), tone: "neutral" };
  }
}

/**
 * Header/detail variant: attributes the decision when one exists —
 * "Approved by Riley Reviewer on Jul 29, 2026".
 */
export function analysisLifecycleDetail(
  analysis: Pick<AnalysisResponse, "status" | "reviewStatus" | "latestReviewDecision">,
  formatDate: (iso: string) => string,
): string {
  const { label } = analysisLifecycleStatus(analysis.status, analysis.reviewStatus);
  const decision = analysis.latestReviewDecision;
  if (
    decision &&
    ["approved", "overridden", "rejected"].includes(analysis.reviewStatus) &&
    analysis.status !== "failed"
  ) {
    return `${label} by ${decision.decidedByName} on ${formatDate(decision.decidedAt)}`;
  }
  return label;
}
