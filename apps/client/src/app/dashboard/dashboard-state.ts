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
