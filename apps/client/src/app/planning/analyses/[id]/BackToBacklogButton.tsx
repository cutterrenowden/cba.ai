import { ButtonLink } from "@/components/planning/ui";

/**
 * Link back to the input step (step 1, "Describe the work") so the user can
 * edit the backlog and rerun. When the analysis id is known the composer
 * restores the FULL stored submission (backlog text or items, budget,
 * deadline, risk tolerance) via ?from=<id>; the goal query param remains as
 * the legacy fallback for analyses without stored input.
 */
export function backToBacklogHref(goal: string, analysisId?: string): string {
  if (analysisId) {
    return `/planning/analyses/new?from=${encodeURIComponent(analysisId)}`;
  }
  const trimmed = goal.trim();
  const query = trimmed ? `?goal=${encodeURIComponent(trimmed)}` : "";
  return `/planning/analyses/new${query}`;
}

export function BackToBacklogButton({ goal, analysisId }: { goal: string; analysisId?: string }) {
  return (
    <ButtonLink href={backToBacklogHref(goal, analysisId)} variant="secondary">
      Back to backlog
    </ButtonLink>
  );
}
