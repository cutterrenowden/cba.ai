import { describe, expect, it } from "vitest";

import {
  checkRepositoryContext,
  effectiveLinesOfCode,
  repositoryContextPerLoop,
  repositoryScaleClass,
  UNAVAILABLE_REPOSITORY_SIGNALS,
  type RepositorySignals,
} from "./repo-signals";

function repo(overrides: Partial<RepositorySignals> = {}): RepositorySignals {
  return { provenance: "fixture", capturedAt: "2026-08-03", ...overrides };
}

describe("repository scale — what is known, and what is honestly not", () => {
  it("returns null rather than a default when no repository is known", () => {
    expect(effectiveLinesOfCode(undefined)).toBeNull();
    expect(effectiveLinesOfCode(UNAVAILABLE_REPOSITORY_SIGNALS)).toBeNull();
    expect(repositoryContextPerLoop(UNAVAILABLE_REPOSITORY_SIGNALS)).toBeNull();
    expect(repositoryScaleClass(undefined)).toBe("unknown");
  });

  it("falls back through declared total, per-language sum, then file count", () => {
    expect(effectiveLinesOfCode(repo({ totalLinesOfCode: 120_000 }))).toBe(120_000);
    expect(
      effectiveLinesOfCode(repo({ linesOfCodeByLanguage: { typescript: 80_000, sql: 5_000 } })),
    ).toBe(85_000);
    // 400 files at the stated 120 lines per file.
    expect(effectiveLinesOfCode(repo({ sourceFileCount: 400 }))).toBe(48_000);
  });

  it("classifies size into five bands", () => {
    expect(repositoryScaleClass(repo({ totalLinesOfCode: 8_000 }))).toBe("small");
    expect(repositoryScaleClass(repo({ totalLinesOfCode: 120_000 }))).toBe("medium");
    expect(repositoryScaleClass(repo({ totalLinesOfCode: 900_000 }))).toBe("large");
    expect(repositoryScaleClass(repo({ totalLinesOfCode: 5_000_000 }))).toBe("very_large");
  });
});

describe("codebase size changes the largest term in the forecast", () => {
  it("a 5k-line service and a 5M-line monorepo no longer produce the same context", () => {
    const tiny = repositoryContextPerLoop(repo({ totalLinesOfCode: 5_000 }))!;
    const huge = repositoryContextPerLoop(repo({ totalLinesOfCode: 5_000_000 }))!;
    expect(huge.perLoopCachedRead.expected).toBeGreaterThan(tiny.perLoopCachedRead.expected);
    // The defect this closes, stated as a number: they used to be identical.
    expect(huge.perLoopCachedRead.expected / tiny.perLoopCachedRead.expected).toBeGreaterThan(1.5);
  });

  it("grows LOGARITHMICALLY, not proportionally — a 1000x repository is not a 1000x prompt", () => {
    const small = repositoryContextPerLoop(repo({ totalLinesOfCode: 6_000 }))!;
    const large = repositoryContextPerLoop(repo({ totalLinesOfCode: 6_000_000 }))!;
    const sizeRatio = 1_000;
    const contextRatio = large.perLoopCachedRead.expected / small.perLoopCachedRead.expected;
    expect(contextRatio).toBeLessThan(10);
    expect(contextRatio).toBeLessThan(sizeRatio / 100);
  });

  it("reproduces the pre-existing 50k benchmark at the reference codebase size", () => {
    // The anchor is a restatement of the old flat constant at a stated scale,
    // not a new measurement — so at the reference size nothing moves.
    const reference = repositoryContextPerLoop(repo({ totalLinesOfCode: 60_000 }))!;
    expect(reference.perLoopCachedRead.expected).toBe(50_000);
  });

  it("is bounded at both ends, so no repository size can produce an absurd prompt", () => {
    const empty = repositoryContextPerLoop(repo({ totalLinesOfCode: 1 }))!;
    const galactic = repositoryContextPerLoop(repo({ totalLinesOfCode: 5_000_000_000 }))!;
    expect(empty.perLoopCachedRead.expected).toBeGreaterThanOrEqual(15_000);
    expect(galactic.perLoopCachedRead.expected).toBeLessThanOrEqual(200_000);
  });

  it("charges a saturating premium for cross-package navigation, never a linear one", () => {
    const single = repositoryContextPerLoop(
      repo({ totalLinesOfCode: 300_000, packageCount: 1 }),
    )!;
    const twenty = repositoryContextPerLoop(
      repo({ totalLinesOfCode: 300_000, packageCount: 20 }),
    )!;
    const twoHundred = repositoryContextPerLoop(
      repo({ totalLinesOfCode: 300_000, packageCount: 200 }),
    )!;
    expect(twenty.perLoopCachedRead.expected).toBeGreaterThan(single.perLoopCachedRead.expected);
    // Saturated: ten times the packages beyond the saturation point adds nothing.
    expect(twoHundred.perLoopCachedRead.expected).toBe(twenty.perLoopCachedRead.expected);
    expect(twenty.perLoopCachedRead.expected / single.perLoopCachedRead.expected).toBeLessThan(1.3);
  });

  it("keeps the range ordered and says what produced the number", () => {
    const estimate = repositoryContextPerLoop(repo({ totalLinesOfCode: 400_000, packageCount: 8 }))!;
    const { optimistic, expected, pessimistic } = estimate.perLoopCachedRead;
    expect(optimistic).toBeLessThanOrEqual(expected);
    expect(expected).toBeLessThanOrEqual(pessimistic);
    expect(estimate.basis).toContain("400k lines");
    expect(estimate.basis).toContain("packages");
    // The mapping is a benchmark and must never read as a measurement.
    expect(estimate.basis).toContain("neighbourhood of a change");
    expect(estimate.calibrated).toBe(false);
  });
});

describe("the repository check Layer 3 runs", () => {
  it("reports unavailable — never passed — when no repository is connected", () => {
    const verdict = checkRepositoryContext(undefined, 50_000);
    expect(verdict.status).toBe("unavailable");
    expect(verdict.detail).toContain("could not be checked against anything");
    expect(verdict.ratio).toBeUndefined();
  });

  it("passes a context assumption that matches the codebase", () => {
    const verdict = checkRepositoryContext(repo({ totalLinesOfCode: 60_000 }), 50_000);
    expect(verdict.status).toBe("passed");
    expect(verdict.detail).toContain("is a benchmark, not a measurement");
  });

  it("fails a huge repository priced as a tiny one, and the reverse", () => {
    const hugeTreatedAsTiny = checkRepositoryContext(
      repo({ totalLinesOfCode: 5_000_000 }),
      5_000,
    );
    expect(hugeTreatedAsTiny.status).toBe("failed");
    expect(hugeTreatedAsTiny.detail).toContain("beyond the 3x band");

    const tinyTreatedAsHuge = checkRepositoryContext(repo({ totalLinesOfCode: 3_000 }), 500_000);
    expect(tinyTreatedAsHuge.status).toBe("failed");
  });

  it("is invariant to the effort estimate by construction — both sides are per-loop", () => {
    // The property that makes it a genuinely independent route: nothing here
    // reads agent-hours, effort-hours, item counts or duration.
    const signals = repo({ totalLinesOfCode: 250_000 });
    const once = checkRepositoryContext(signals, 62_000);
    const again = checkRepositoryContext(signals, 62_000);
    expect(once).toEqual(again);
    expect(once.status).toBe("passed");
  });
});
