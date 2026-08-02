import type { PublicPlanPhase } from "@cba/contracts";
import { describe, expect, it } from "vitest";

import { laterPhaseSequence, phaseParallelFlags } from "./phase-sequence";

function phase(
  index: number,
  name: string,
  overrides: Partial<PublicPlanPhase> = {},
): PublicPlanPhase {
  return {
    index,
    name,
    startWeek: index * 4,
    finishWeek: index * 4 + 4,
    packetIds: [`P${index}`],
    dependsOnPhaseIndexes: index > 0 ? [index - 1] : [],
    humanRoles: ["Engineers"],
    aiAssisted: false,
    cost: { optimistic: 1, expected: 2, pessimistic: 3 },
    parallelWithPrevious: false,
    risks: [],
    ...overrides,
  };
}

describe("phaseParallelFlags", () => {
  it("keeps a flag on a phase that is genuinely independent of its predecessor", () => {
    const phases = [
      phase(0, "Foundation"),
      phase(1, "Build — frontend", { dependsOnPhaseIndexes: [], parallelWithPrevious: true }),
    ];
    expect(phaseParallelFlags(phases)).toEqual([false, true]);
  });

  it("clears a flag the phase's own dependency list contradicts", () => {
    // Exactly the stored shape the panel saw: every "Build —" phase carries
    // Depends-on [previous] AND parallelWithPrevious: true.
    const phases = [
      phase(0, "Foundation"),
      phase(1, "Build — backend", { parallelWithPrevious: true }),
      phase(2, "Build — frontend", { parallelWithPrevious: true }),
      phase(3, "Build — data", { parallelWithPrevious: true }),
      phase(4, "Build — backend (part 2)", { parallelWithPrevious: true }),
    ];
    expect(phaseParallelFlags(phases)).toEqual([false, false, false, false, false]);
  });

  it("clears a flag when the dependency runs through an intervening phase", () => {
    const phases = [
      phase(0, "Foundation"),
      phase(1, "Build — backend", { dependsOnPhaseIndexes: [0] }),
      // Depends on 0 only, but 1 depends on 0 too — 2 is still downstream of
      // 1 only if a path exists; here there is none, so the flag survives.
      phase(2, "Build — frontend", { dependsOnPhaseIndexes: [0], parallelWithPrevious: true }),
      // ...whereas this one reaches phase 2 through phase 3's chain.
      phase(3, "Verification & rollout", { dependsOnPhaseIndexes: [2], parallelWithPrevious: true }),
    ];
    expect(phaseParallelFlags(phases)).toEqual([false, false, true, false]);
  });

  it("never invents a flag the engine did not set", () => {
    const phases = [
      phase(0, "Foundation"),
      phase(1, "Build — frontend", { dependsOnPhaseIndexes: [] }),
    ];
    expect(phaseParallelFlags(phases)).toEqual([false, false]);
  });
});

describe("laterPhaseSequence", () => {
  it("uses ‘then’ for a sequential plan", () => {
    const phases = [phase(0, "Foundation"), phase(1, "Build — backend"), phase(2, "Verification & rollout")];
    expect(laterPhaseSequence(phases)).toBe("Build — backend, then Verification & rollout");
  });

  it("groups a genuine parallel run", () => {
    const phases = [
      phase(0, "Foundation"),
      phase(1, "Build — backend"),
      phase(2, "Build — frontend", { dependsOnPhaseIndexes: [0], parallelWithPrevious: true }),
      phase(3, "Verification & rollout", { dependsOnPhaseIndexes: [2] }),
    ];
    expect(laterPhaseSequence(phases)).toBe(
      "Build — backend and Build — frontend in parallel, then Verification & rollout",
    );
  });

  it("says so when the next phase overlaps the opening phase", () => {
    // A single later phase flagged parallel used to render as a bare name,
    // reading as "after Foundation" while its timeline row said "Runs in
    // parallel with the previous phase".
    const phases = [
      phase(0, "Foundation"),
      phase(1, "Build — frontend", { dependsOnPhaseIndexes: [], parallelWithPrevious: true }),
    ];
    expect(laterPhaseSequence(phases)).toBe(
      "Build — frontend — running alongside “Foundation”",
    );
  });

  it("reports a sequence for stored payloads whose flags contradict their dependencies", () => {
    const phases = [
      phase(0, "Foundation"),
      phase(1, "Build — backend", { parallelWithPrevious: true }),
      phase(2, "Build — frontend", { parallelWithPrevious: true }),
      phase(3, "Build — data", { parallelWithPrevious: true }),
    ];
    expect(laterPhaseSequence(phases)).toBe(
      "Build — backend, then Build — frontend, then Build — data",
    );
  });

  it("is empty when there is nothing after the opening phase", () => {
    expect(laterPhaseSequence([phase(0, "Foundation")])).toBe("");
    expect(laterPhaseSequence([])).toBe("");
  });
});
