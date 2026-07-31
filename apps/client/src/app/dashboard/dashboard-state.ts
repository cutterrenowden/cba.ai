import type { AnalysisResponse } from "@cba/contracts";

export type WorkflowState = {
  label: string;
  hint: string;
  href: string;
  done: boolean;
};

type AnalysisWithOptionalUpdate = AnalysisResponse & {
  /** Reserved for a future API timestamp; current responses expose createdAt only. */
  updatedAt?: string;
};

const ACTIONABLE_STATUS_PRIORITY: Partial<Record<AnalysisResponse["reviewStatus"], number>> = {
  info_requested: 0,
  pending: 1,
};

function updatedAtForSort(analysis: AnalysisWithOptionalUpdate): string {
  return analysis.updatedAt ?? "";
}

export function selectFeaturedAnalysis(
  analyses: AnalysisResponse[],
): AnalysisResponse | undefined {
  return [...analyses].sort((left, right) => {
    const leftPriority = ACTIONABLE_STATUS_PRIORITY[left.reviewStatus] ?? 2;
    const rightPriority = ACTIONABLE_STATUS_PRIORITY[right.reviewStatus] ?? 2;

    if (leftPriority !== rightPriority) return leftPriority - rightPriority;

    const updatedComparison = updatedAtForSort(right).localeCompare(updatedAtForSort(left));
    if (updatedComparison !== 0) return updatedComparison;

    return right.createdAt.localeCompare(left.createdAt);
  })[0];
}

export function currentWorkflowStep(steps: WorkflowState[]): WorkflowState | undefined {
  return steps.find((step) => !step.done);
}

export function isFirstTimeUser(analyses: AnalysisResponse[]): boolean {
  return analyses.length === 0;
}

/**
 * Whether the reviewer-decision workflow step is done for the FEATURED
 * analysis (audit 02-product-ux-V1-02 / 09v-n6): the strip used to mark
 * the step completed if ANY analysis had ever been decided, contradicting
 * the hero card directly above it once several analyses were in flight.
 * Scoping to the featured analysis keeps hero and strip telling one story.
 */
export function reviewStepDone(featured: AnalysisResponse | undefined): boolean {
  if (!featured) return false;
  return ["approved", "overridden", "rejected"].includes(featured.reviewStatus);
}

/**
 * Whether the export workflow step is done for the FEATURED analysis: at
 * least one export row belongs to it (same scoping rationale as
 * `reviewStepDone`).
 */
export function exportStepDone(
  featured: AnalysisResponse | undefined,
  reports: Array<{ analysisId: string | null }>,
): boolean {
  if (!featured) return false;
  return reports.some((report) => report.analysisId === featured.id);
}
