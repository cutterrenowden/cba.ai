/**
 * Regime-sentinel tests: simulated regime changes against the real corpus.
 *
 * Every simulation is DETERMINISTIC — synthetic observations are constructed
 * arithmetically from regime medians or from real corpus rows, never sampled.
 * The corpus is the committed corpus-v2 (finalized output tokens); it is one
 * regime family throughout (claude-sonnet-5 @ 2.1.x), which is what makes it
 * a usable reference here.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";

import {
  HARD_Z,
  MIN_REFERENCE,
  regimeFamily,
  runRegimeSentinel,
  SD_FLOOR,
  type SentinelObservation,
} from "./regime-sentinel";

const here = dirname(fileURLToPath(import.meta.url));
const corpusPath = join(
  here,
  "..",
  "..",
  "..",
  "results",
  "calibration",
  "corpus-v2.json",
);
const corpus: SentinelObservation[] = JSON.parse(
  readFileSync(corpusPath, "utf8"),
).observations;

/**
 * A synthetic observation pinned to the regime medians of corpus-v2, so each
 * test moves exactly the metric it claims to move and nothing else.
 * Medians (all 14 rows): requests 10.5→11, tokens/request 57,088, median
 * context/request 59,925, output/turn ~902, api s/request 10.36.
 */
function syntheticAtMedians(overrides: Partial<SentinelObservation> = {}): SentinelObservation {
  const requests = 11;
  const outputTokens = 900 * 11; // ~median output/turn x turns
  const total = 57_088 * requests;
  const inputSide = total - outputTokens;
  const cacheReadTokens = Math.round(inputSide * 0.93);
  const cacheCreationTokens = inputSide - cacheReadTokens - 200;
  return {
    runId: "synthetic-probe-r1",
    taskId: "synthetic-probe",
    modelId: "claude-sonnet-5",
    agentVersion: "2.1.240",
    implementerApiRequests: requests,
    turns: 11,
    toolCalls: 10,
    toolCallsByName: { Bash: 5, Edit: 3, Read: 2 },
    toolDenials: 0,
    activeAgentHours: 0.035,
    apiDurationHours: (10.36 * requests) / 3600,
    uncachedInputTokens: 200,
    cacheCreationTokens,
    cacheReadTokens,
    outputTokens,
    implementationTotalTokens: total,
    medianContextPerRequest: 59_925,
    acceptanceAllPassed: true,
    exitStatus: "completed",
    ...overrides,
  } as SentinelObservation;
}

/** A synthetic rerun of the changesurface frozen task (E5 shape): r1's own
 * numbers under a fresh runId, so the task-scoped reference (r1,r2,r3) holds. */
function changesurfaceRerun(overrides: Partial<SentinelObservation> = {}): SentinelObservation {
  const r1 = corpus.find(
    (o) => o.runId === "cba-ai-layer1--cba-changesurface-match-feature--r1",
  )!;
  return { ...r1, runId: "sentinel-rerun-changesurface", agentVersion: "2.1.240", ...overrides };
}

describe("regime keying", () => {
  it("pools 2.1.226 and 2.1.232 into one family and separates 2.2/3.x/other models", () => {
    expect(regimeFamily("claude-sonnet-5", "2.1.226")).toBe("claude-sonnet-5@2.1");
    expect(regimeFamily("claude-sonnet-5", "2.1.232")).toBe("claude-sonnet-5@2.1");
    expect(regimeFamily("claude-sonnet-5", "2.2.1")).not.toBe("claude-sonnet-5@2.1");
    expect(regimeFamily("claude-sonnet-5", "3.0.1")).not.toBe("claude-sonnet-5@2.1");
    expect(regimeFamily("claude-opus-5", "2.1.226")).not.toBe("claude-sonnet-5@2.1");
  });

  it("refuses a mixed-regime batch loudly", () => {
    expect(() =>
      runRegimeSentinel(
        [changesurfaceRerun(), changesurfaceRerun({ runId: "x2", agentVersion: "3.0.0" })],
        corpus,
      ),
    ).toThrow(/regime families/);
  });
});

describe("consistent regime", () => {
  it("rules a faithful rerun of a frozen task consistent with no actions", () => {
    const verdict = runRegimeSentinel([changesurfaceRerun()], corpus);
    expect(verdict.status).toBe("consistent");
    expect(verdict.referenceScope).toBe("task");
    expect(verdict.triggeredActions).toEqual([]);
    expect(verdict.success.newFailures).toBe(0);
    // No metric shows even a soft signal: the rerun IS the reference median.
    expect(verdict.metrics.filter((m) => m.signal === "soft" || m.signal === "hard")).toEqual([]);
  });
});

describe("simulated regime changes", () => {
  it("2x N drift (same tokens/request, same latency/request) trips the request anchor", () => {
    const rerun = changesurfaceRerun();
    const drifted = changesurfaceRerun({
      implementerApiRequests: rerun.implementerApiRequests * 2 - 1, // 21 vs ref 10-11
      turns: rerun.turns * 2 - 1,
      toolCalls: rerun.toolCalls * 2,
      toolCallsByName: { Bash: 10, Edit: 6, Read: 4 },
      activeAgentHours: rerun.activeAgentHours * 2,
      apiDurationHours: ((rerun.apiDurationHours * 3600) / rerun.implementerApiRequests) * 21 / 3600,
      implementationTotalTokens: Math.round(
        (rerun.implementationTotalTokens / rerun.implementerApiRequests) * 21,
      ),
      cacheReadTokens: Math.round((rerun.cacheReadTokens / rerun.implementerApiRequests) * 21),
      cacheCreationTokens: Math.round(
        (rerun.cacheCreationTokens / rerun.implementerApiRequests) * 21,
      ),
      uncachedInputTokens: Math.round(
        (rerun.uncachedInputTokens / rerun.implementerApiRequests) * 21,
      ),
      outputTokens: Math.round((rerun.outputTokens / rerun.turns) * 21),
    });
    // Keep the additive identity intact after rounding.
    drifted.implementationTotalTokens =
      drifted.uncachedInputTokens +
      drifted.cacheCreationTokens +
      drifted.cacheReadTokens +
      drifted.outputTokens;

    const verdict = runRegimeSentinel([drifted], corpus);
    expect(verdict.status).toBe("shifted");
    const requests = verdict.metrics.find((m) => m.metric === "requestsPerTask")!;
    expect(requests.signal).toBe("hard");
    // Task-scoped reference (10, 11, 11) has near-zero raw spread; the floor
    // is what keeps the z finite and honest.
    expect(requests.sdFloored).toBe(true);
    expect(requests.sdLn).toBe(SD_FLOOR);
    expect(verdict.triggeredActions).toContain("widen-uncertainty");
    expect(verdict.triggeredActions).toContain("reset-partial-pooling");
    // One anchor moved; the regime is not broadly different.
    expect(verdict.triggeredActions).not.toContain("demand-new-calibration");
    // The unmoved links stay quiet — the drift is localized, not smeared.
    for (const key of ["tokensPerRequest", "apiSecondsPerRequest", "outputPerTurn"] as const) {
      expect(verdict.metrics.find((m) => m.metric === key)!.signal).toBe("none");
    }
  });

  it("composition flip (cache-read share 0.95 -> 0.45 at constant totals) trips the composition anchor", () => {
    const rerun = changesurfaceRerun();
    const inputSide =
      rerun.uncachedInputTokens + rerun.cacheCreationTokens + rerun.cacheReadTokens;
    const flippedRead = Math.round(inputSide * 0.45);
    const flipped = changesurfaceRerun({
      cacheReadTokens: flippedRead,
      cacheCreationTokens: inputSide - flippedRead - rerun.uncachedInputTokens,
    });
    const verdict = runRegimeSentinel([flipped], corpus);
    expect(verdict.status).toBe("shifted");
    const composition = verdict.metrics.find((m) => m.metric === "cacheReadShareLogit")!;
    expect(composition.signal).toBe("hard");
    // Totals were held constant, so the tight tokens-per-request link is quiet:
    expect(verdict.metrics.find((m) => m.metric === "tokensPerRequest")!.signal).toBe("none");
    expect(verdict.triggeredActions).toContain("reset-partial-pooling");
  });

  it("latency doubling: ONE observation against the cross-task spread honestly cannot rule a shift", () => {
    const slow = syntheticAtMedians({
      apiDurationHours: (2 * 10.36 * 11) / 3600,
    });
    const verdict = runRegimeSentinel([slow], corpus);
    // Regime scope (unknown task), sd_ln ~ 0.40: z(ln 2) ~ 1.7 < 2.
    expect(verdict.referenceScope).toBe("regime");
    const latency = verdict.metrics.find((m) => m.metric === "apiSecondsPerRequest")!;
    expect(latency.signal).toBe("none");
    expect(latency.zAbs).toBeGreaterThan(1.5);
    expect(latency.zAbs).toBeLessThan(2);
    expect(verdict.status).toBe("consistent");
  });

  it("latency doubling: FOUR concordant observations cross the hard threshold", () => {
    const batch = [0, 1, 2, 3].map((i) =>
      syntheticAtMedians({
        runId: `synthetic-slow-r${i}`,
        apiDurationHours: (2 * 10.36 * 11) / 3600,
      }),
    );
    const verdict = runRegimeSentinel(batch, corpus);
    const latency = verdict.metrics.find((m) => m.metric === "apiSecondsPerRequest")!;
    // se = sd/sqrt(4) ~ 0.20; z = ln2/0.20 ~ 3.46 >= HARD_Z.
    expect(latency.zAbs).toBeGreaterThan(HARD_Z);
    expect(latency.signal).toBe("hard");
    expect(verdict.status).toBe("shifted");
    expect(verdict.triggeredActions).toContain("widen-uncertainty");
    expect(verdict.triggeredActions).toContain("reset-partial-pooling");
  });

  it("new-version cold start (agent 3.x): insufficient + demand-new-calibration, never a silent borrow", () => {
    const verdict = runRegimeSentinel([changesurfaceRerun({ agentVersion: "3.0.1" })], corpus);
    expect(verdict.status).toBe("insufficient");
    expect(verdict.regime.coldStart).toBe(true);
    expect(verdict.triggeredActions).toContain("widen-uncertainty");
    expect(verdict.triggeredActions).toContain("demand-new-calibration");
    expect(verdict.metrics).toEqual([]);
  });

  it("new-model cold start (opus): same ruling", () => {
    const verdict = runRegimeSentinel([changesurfaceRerun({ modelId: "claude-opus-5" })], corpus);
    expect(verdict.status).toBe("insufficient");
    expect(verdict.regime.coldStart).toBe(true);
    expect(verdict.triggeredActions).toContain("demand-new-calibration");
  });

  it("broad break (N drift + latency jump + composition flip together) demands new calibration", () => {
    const rerun = changesurfaceRerun();
    const inputSide =
      rerun.uncachedInputTokens + rerun.cacheCreationTokens + rerun.cacheReadTokens;
    const flippedRead = Math.round(inputSide * 0.45);
    const broken = changesurfaceRerun({
      implementerApiRequests: 21,
      turns: 21,
      apiDurationHours: (2 * ((rerun.apiDurationHours * 3600) / rerun.implementerApiRequests) * 21) / 3600,
      cacheReadTokens: flippedRead,
      cacheCreationTokens: inputSide - flippedRead - rerun.uncachedInputTokens,
    });
    const verdict = runRegimeSentinel([broken], corpus);
    expect(verdict.status).toBe("shifted");
    const hard = verdict.metrics.filter((m) => m.signal === "hard");
    expect(hard.length).toBeGreaterThanOrEqual(3);
    expect(verdict.triggeredActions).toContain("demand-new-calibration");
  });
});

describe("success-rate honesty", () => {
  it("a single failure stays inside the rule-of-three bound: consistent, but bands widen", () => {
    const failed = changesurfaceRerun({ acceptanceAllPassed: false });
    const verdict = runRegimeSentinel([failed], corpus);
    expect(verdict.status).toBe("consistent");
    expect(verdict.success.signal).toBe("none");
    expect(verdict.success.newFailures).toBe(1);
    expect(verdict.success.note).toMatch(/rule-of-three/);
    expect(verdict.triggeredActions).toContain("widen-uncertainty");
    expect(verdict.triggeredActions).not.toContain("demand-new-calibration");
  });

  it("repeated failure in a small batch is a soft signal, never a hard regime alarm on its own", () => {
    const batch = [0, 1, 2].map((i) =>
      changesurfaceRerun({
        runId: `sentinel-fail-r${i}`,
        acceptanceAllPassed: i < 2 ? false : true,
      }),
    );
    const verdict = runRegimeSentinel(batch, corpus);
    expect(verdict.success.signal).toBe("soft");
    // One soft signal alone does not shift the verdict...
    expect(verdict.status).toBe("consistent");
    // ...but it must widen.
    expect(verdict.triggeredActions).toContain("widen-uncertainty");
  });
});

describe("small-n honesty on the reference side", () => {
  it("fewer than MIN_REFERENCE in-regime rows is insufficient, not a guess", () => {
    const tiny = corpus.slice(0, MIN_REFERENCE - 1);
    const verdict = runRegimeSentinel([changesurfaceRerun()], tiny);
    expect(verdict.status).toBe("insufficient");
    expect(verdict.regime.coldStart).toBe(false);
    expect(verdict.triggeredActions).toContain("widen-uncertainty");
  });

  it("an empty batch is insufficient", () => {
    expect(runRegimeSentinel([], corpus).status).toBe("insufficient");
  });
});
