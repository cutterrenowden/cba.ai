import type { PublicPlanPhase } from "@cba/contracts";

/**
 * One source of truth for "does this phase run alongside the previous one" —
 * shared by the hero's "Then: …" sentence and the execution-timeline rows,
 * so the two can no longer describe the same phases differently.
 *
 * The engine decides this (`phase.parallelWithPrevious`, derived from the
 * schedule and the dependency graph). This function only ever CLEARS a flag
 * the payload's own dependency list contradicts — a phase that waits on the
 * previous phase's output cannot be running alongside it. It never sets one.
 *
 * The guard exists because stored analyses predate the engine fix and still
 * carry flags computed by the old "starts before the previous one finishes"
 * rule, which marked dependency-downstream phases parallel (evaluator panel:
 * the hero read "Then: Build — backend, then Build — frontend, then Build —
 * data, then Build — backend (part 2)" while the timeline labelled all four
 * "Runs in parallel with the previous phase"). Without it, making the two
 * surfaces agree would just spread the wrong answer to both.
 */
export function phaseParallelFlags(phases: readonly PublicPlanPhase[]): boolean[] {
  const closure = phases.map((phase) => new Set(phase.dependsOnPhaseIndexes));
  for (let index = 0; index < closure.length; index += 1) {
    for (const ancestor of [...closure[index]]) {
      // Dependencies only point at earlier phases, so ancestors are closed
      // by the time this index is reached.
      for (const deeper of closure[ancestor] ?? []) closure[index].add(deeper);
    }
  }
  return phases.map(
    (phase, index) =>
      index > 0 && phase.parallelWithPrevious && !closure[index].has(index - 1),
  );
}

/** "a, b, and c" */
function joinList(parts: string[]): string {
  if (parts.length <= 1) return parts[0] ?? "";
  if (parts.length === 2) return `${parts[0]} and ${parts[1]}`;
  return `${parts.slice(0, -1).join(", ")}, and ${parts[parts.length - 1]}`;
}

/**
 * The phases after the first, worded to MATCH their own parallel flags:
 * consecutive phases that run alongside their predecessor are grouped and
 * joined with "… in parallel", everything else with ", then". When the
 * first of them overlaps the opening phase, the sentence says so instead of
 * implying it starts after that phase ends.
 *
 * Returns "" when there is nothing after the opening phase.
 */
export function laterPhaseSequence(phases: readonly PublicPlanPhase[]): string {
  if (phases.length < 2) return "";
  const parallel = phaseParallelFlags(phases);
  const later = phases.slice(1);

  const groups: string[][] = [];
  later.forEach((phase, offset) => {
    const index = offset + 1;
    // The first "later" phase can only be grouped with phase 0, which is not
    // named in this sentence — so it always opens a group, and its overlap
    // with the opening phase is stated separately below.
    if (offset === 0 || !parallel[index]) groups.push([phase.name]);
    else groups[groups.length - 1].push(phase.name);
  });

  const rendered = groups.map((names) =>
    names.length === 1 ? names[0] : `${joinList(names)} in parallel`,
  );
  if (parallel[1]) {
    rendered[0] = `${rendered[0]} — running alongside “${phases[0].name}”`;
  }
  return rendered.join(", then ");
}
