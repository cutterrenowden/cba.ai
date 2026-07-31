import { ButtonLink } from "@/components/planning/ui";

/**
 * Link back to the input step (step 1, "Describe the work") so the user can
 * edit the backlog and rerun. The previous goal is carried over via the
 * `goal` query param — the new-analysis form pre-fills it — preserving that
 * input where possible. An empty goal is simply omitted.
 */
export function backToBacklogHref(goal: string): string {
  const trimmed = goal.trim();
  const query = trimmed ? `?goal=${encodeURIComponent(trimmed)}` : "";
  return `/planning/analyses/new${query}`;
}

export function BackToBacklogButton({ goal }: { goal: string }) {
  return (
    <ButtonLink href={backToBacklogHref(goal)} variant="secondary">
      Back to backlog
    </ButtonLink>
  );
}
