/**
 * THE APPARATUS REPAIRS, EACH PROVEN AGAINST THE FAILURE THAT DEMANDED IT.
 *
 * Three defects took down the first paid execution (r2), in order:
 *
 *   1. lowercase tool identifiers granted nothing — the executor was blocked;
 *   2. dependency setup mutated 787 tracked package-store files, which the
 *      change surface attributed to the agent;
 *   3. the 500-file cap on the acceptance lists THREW, erasing the session,
 *      the usage and the ledger three stages after the money was spent.
 *
 * Every test here reproduces one of those shapes synthetically — no paid call,
 * no network — and asserts the repaired harness now produces a durable,
 * correctly-classified result instead. The deterministic validity gate is
 * tested against the same shapes, because a gate that has never seen the
 * failure it exists to catch is a checklist, not a check.
 */
import { describe, expect, it } from "vitest";

import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import {
  committedSpendUsd,
  loadExperimentLedger,
  reserveExperimentSpend,
  settleExperimentSpend,
} from "../experiment-budget";
import { assessCalibrationValidity, describeValidity } from "../validity";
import { parseStreamJson } from "./claude-code";
import { createFakeHost } from "./fake-host";
import { runBenchmarkPipeline } from "./pipeline";
import { parseTestCount, runAcceptance } from "./acceptance";
import { prepareIsolatedCheckout } from "./workspace";
import {
  SETUP_BASELINE_SHA,
  agentStreamJson,
  frozenRecordFixture,
  scriptFor,
} from "./test-fixtures";

const RECORD_PATH = "/repo/results/frozen.json";

function frozenFiles(record: ReturnType<typeof frozenRecordFixture>) {
  return { [RECORD_PATH]: JSON.stringify(record) };
}

const liveEnv = {
  RUN_PAID_BENCHMARKS: "true",
  ANTHROPIC_API_KEY: "sk-ant-not-a-real-key",
};

const liveOptions = {
  mode: "live" as const,
  recordPath: RECORD_PATH,
  repoRoot: "/repo",
  checkoutSource: "/repo",
  checkoutDestination: "/tmp/bench",
  limits: { implementationUsd: 10, evaluatorUsd: 6, combinedUsd: 20, maxLiveRuns: 1 },
  declaredBillingMode: "api_credits" as const,
};

// ===========================================================================
// Repair 2: the setup baseline
// ===========================================================================

describe("the measurement baseline separates setup from the run", () => {
  it("commits the post-install tree and reports its sha separately from the pinned commit", async () => {
    const host = createFakeHost({ commands: scriptFor({ gitClean: true }) });
    const checkout = await prepareIsolatedCheckout(host, {
      source: "/repo",
      destination: "/tmp/bench",
      commitSha: "55b3ef16189c0dea0d74208bc4a318fef1f6a841",
      mode: "live",
    });
    expect(checkout.prepared).toBe(true);
    // The pinned-commit verification still read the FIRST rev-parse...
    expect(checkout.verifiedHeadSha).toBe("55b3ef16189c0dea0d74208bc4a318fef1f6a841");
    // ...and the baseline is the SECOND, a different commit by construction.
    expect(checkout.setupCommitSha).toBe(SETUP_BASELINE_SHA);
    const rendered = host.ranCommands.join("\n");
    expect(rendered).toContain("add -A");
    expect(rendered).toContain("--allow-empty");
    expect(rendered).toContain("--no-verify");
  });

  it("diffs the run against the baseline, not against the pinned commit", async () => {
    const record = frozenRecordFixture();
    const host = createFakeHost({
      env: liveEnv,
      files: frozenFiles(record),
      commands: scriptFor({ gitClean: true, agentSucceeds: true, testsPass: true }),
    });
    const result = await runBenchmarkPipeline(host, { ...liveOptions, confirmation: record.runId });

    expect(result.record?.execution?.setupCommitSha).toBe(SETUP_BASELINE_SHA);
    // Only GIT invocations: the evaluator's claude command legitimately quotes
    // the starting commit inside its briefing prompt.
    const diffs = host.ranCommands.filter(
      (command) => command.startsWith("git ") && command.includes("diff --name-only"),
    );
    expect(diffs.length).toBeGreaterThan(0);
    for (const diff of diffs) {
      expect(diff).toContain(SETUP_BASELINE_SHA);
      expect(diff).not.toContain("55b3ef16189c0dea0d74208bc4a318fef1f6a841");
    }
    // And the run still measures: setup noise no longer pollutes the surface.
    expect(result.record?.outcome.status).toBe("measured");
  });
});

// ===========================================================================
// Repair 3: the change-surface cap truncates instead of throwing
// ===========================================================================

describe("a change surface past the cap is a structured failure, not a crash", () => {
  it("truncates the lists, keeps the real count, and flags the record", async () => {
    const record = frozenRecordFixture();
    const host = createFakeHost({ commands: scriptFor({ gitClean: true, testsPass: true }) });
    const run = await runAcceptance(host, {
      record,
      checkoutPath: "/tmp/bench",
      changedFiles: Array.from({ length: 787 }, (_, i) => `.pnpm-store/v11/files/${i}`),
      mode: "live",
    });
    expect(run.acceptance.changedFiles).toHaveLength(500);
    expect(run.acceptance.changeSurfaceExceeded).toBe(true);
    expect(run.acceptance.totalChangedFileCount).toBe(787);
    expect(run.notes.join(" ")).toContain("change_surface_exceeded");
  });

  it("survives the exact r2 shape END TO END and writes a durable record", async () => {
    const record = frozenRecordFixture();
    const host = createFakeHost({
      env: liveEnv,
      files: frozenFiles(record),
      commands: scriptFor({
        gitClean: true,
        agentSucceeds: true,
        testsPass: true,
        changedFileCount: 787,
      }),
    });
    const result = await runBenchmarkPipeline(host, { ...liveOptions, confirmation: record.runId });

    // The pipeline did NOT throw; a record exists; the session survived.
    expect(result.record).not.toBeNull();
    expect(result.record?.execution?.session).toBeDefined();
    expect(result.record?.execution?.directUsage).toBeDefined();
    expect(result.record?.execution?.acceptance?.changeSurfaceExceeded).toBe(true);
    expect(result.record?.execution?.acceptance?.totalChangedFileCount).toBe(787);

    // And the gate refuses it as calibration evidence, by name.
    const validity = assessCalibrationValidity(result.record!);
    expect(validity.valid).toBe(false);
    expect(validity.failures.map((failure) => failure.class)).toContain("change_surface_exceeded");
  });
});

// ===========================================================================
// The salvage path: a crash after the paid session keeps the evidence
// ===========================================================================

describe("a pipeline failure after the paid session leaves a durable record", () => {
  it("salvages the session and its ledger into an unavailable record", async () => {
    const record = frozenRecordFixture();
    const inner = createFakeHost({
      env: liveEnv,
      files: frozenFiles(record),
      commands: scriptFor({ gitClean: true, agentSucceeds: true, testsPass: true }),
    });
    // The evaluator invocation explodes — standing in for any post-session
    // defect, which is exactly where r2 died.
    const host = {
      ...inner,
      run: async (spec: Parameters<typeof inner.run>[0]) => {
        if (spec.command === "claude" && spec.args.join(" ").includes("Read,Grep,Glob")) {
          throw new Error("synthetic mid-pipeline explosion");
        }
        return inner.run(spec);
      },
    };
    const result = await runBenchmarkPipeline(host, { ...liveOptions, confirmation: record.runId });

    expect(result.record).not.toBeNull();
    expect(result.record?.outcome.status).toBe("unavailable");
    const outcome = result.record?.outcome as { blockedOn: string[] };
    expect(outcome.blockedOn.join(" ")).toContain("pipeline_failure");
    expect(outcome.blockedOn.join(" ")).toContain("synthetic mid-pipeline explosion");
    // The paid session's evidence survived the crash.
    expect(result.record?.execution?.session).toBeDefined();
    expect(result.record?.execution?.directUsage?.totals.totalTokens).toBeGreaterThan(0);

    const validity = assessCalibrationValidity(result.record!);
    expect(validity.valid).toBe(false);
    expect(validity.failures.map((failure) => failure.class)).toContain("no_measured_outcome");
  });
});

// ===========================================================================
// Repair 1's detector: permission denials are counted, named, and fatal
// ===========================================================================

describe("permission denials are structural, not prose", () => {
  it("counts denials by tool name from the stream", () => {
    const parsed = parseStreamJson(
      agentStreamJson({ permissionDenials: ["Edit", "Write", "Bash"] }),
      { exitCode: 0, timedOut: false },
    );
    expect(parsed.toolDenialCount).toBe(3);
    expect(parsed.toolDenialsByName).toEqual({ Edit: 1, Write: 1, Bash: 1 });
    expect(parsed.warnings.join(" ")).toContain("refused by the permission system");
  });

  it("invalidates a run whose FROZEN tools were refused — the r2 failure, case-insensitively", async () => {
    const record = frozenRecordFixture(); // freezes lowercase read,edit,write,bash,...
    const host = createFakeHost({
      env: liveEnv,
      files: frozenFiles(record),
      commands: scriptFor({
        gitClean: true,
        agentSucceeds: true,
        testsPass: true,
        agentStream: { permissionDenials: ["Edit", "Write", "Bash"] },
      }),
    });
    const result = await runBenchmarkPipeline(host, { ...liveOptions, confirmation: record.runId });

    expect(result.record?.execution?.session?.toolDenialCount).toBe(3);
    const validity = assessCalibrationValidity(result.record!);
    expect(validity.valid).toBe(false);
    expect(validity.failures.map((failure) => failure.class)).toContain(
      "executor_blocked_by_permissions",
    );
    expect(describeValidity(validity)).toContain("executor_blocked_by_permissions");
  });

  it("does NOT invalidate a run for a denial of a tool the config never granted", async () => {
    const record = frozenRecordFixture();
    const host = createFakeHost({
      env: liveEnv,
      files: frozenFiles(record),
      commands: scriptFor({
        gitClean: true,
        agentSucceeds: true,
        testsPass: true,
        // WebSearch is not in the frozen tool list: an agent asking for a tool
        // it was not given is ordinary behaviour, not a broken harness.
        agentStream: { permissionDenials: ["WebSearch"] },
      }),
    });
    const result = await runBenchmarkPipeline(host, { ...liveOptions, confirmation: record.runId });
    const validity = assessCalibrationValidity(result.record!);
    expect(validity.failures.map((failure) => failure.class)).not.toContain(
      "executor_blocked_by_permissions",
    );
  });
});

// ===========================================================================
// The gate passes a genuinely clean run
// ===========================================================================

describe("the validity gate", () => {
  it("passes a clean measured run, and lists everything it checked", async () => {
    const record = frozenRecordFixture();
    const host = createFakeHost({
      env: liveEnv,
      files: frozenFiles(record),
      commands: scriptFor({ gitClean: true, agentSucceeds: true, testsPass: true }),
    });
    const result = await runBenchmarkPipeline(host, { ...liveOptions, confirmation: record.runId });

    const validity = assessCalibrationValidity(result.record!);
    expect(validity.failures).toEqual([]);
    expect(validity.valid).toBe(true);
    expect(validity.checked.length).toBeGreaterThanOrEqual(15);
    expect(describeValidity(validity)).toContain("VALID");
  });

  it("invalidates a run served by a model other than the frozen one", async () => {
    const record = frozenRecordFixture();
    const host = createFakeHost({
      env: liveEnv,
      files: frozenFiles(record),
      commands: scriptFor({ gitClean: true, agentSucceeds: true, testsPass: true }),
    });
    const result = await runBenchmarkPipeline(host, { ...liveOptions, confirmation: record.runId });
    const swapped = JSON.parse(JSON.stringify(result.record));
    for (const row of swapped.execution.directUsage.requests) {
      if (row.role === "implementer") row.modelId = "some-default-from-user-settings";
    }
    const validity = assessCalibrationValidity(swapped);
    expect(validity.valid).toBe(false);
    expect(validity.failures.map((failure) => failure.class)).toContain("wrong_model_served");
  });

  it("accepts a dated snapshot of the frozen model as the same model", async () => {
    const record = frozenRecordFixture();
    const host = createFakeHost({
      env: liveEnv,
      files: frozenFiles(record),
      commands: scriptFor({ gitClean: true, agentSucceeds: true, testsPass: true }),
    });
    const result = await runBenchmarkPipeline(host, { ...liveOptions, confirmation: record.runId });
    const dated = JSON.parse(JSON.stringify(result.record));
    for (const row of dated.execution.directUsage.requests) {
      row.modelId = `${record.preExecution.agentConfig.modelId}-20260301`;
    }
    const validity = assessCalibrationValidity(dated);
    expect(validity.failures.map((failure) => failure.class)).not.toContain("wrong_model_served");
  });

  it("fails closed on a session with no denial accounting at all", async () => {
    const record = frozenRecordFixture();
    const host = createFakeHost({
      env: liveEnv,
      files: frozenFiles(record),
      commands: scriptFor({ gitClean: true, agentSucceeds: true, testsPass: true }),
    });
    const result = await runBenchmarkPipeline(host, { ...liveOptions, confirmation: record.runId });
    const stripped = JSON.parse(JSON.stringify(result.record));
    delete stripped.execution.session.toolDenialCount;
    const validity = assessCalibrationValidity(stripped);
    expect(validity.valid).toBe(false);
    expect(validity.failures.map((failure) => failure.class)).toContain(
      "executor_blocked_by_permissions",
    );
  });
});

// ===========================================================================
// The experiment budget is enforced by code
// ===========================================================================

describe("the experiment budget ledger", () => {
  const withLedger = (test: (path: string) => void) => {
    const dir = mkdtempSync(join(tmpdir(), "cba-ledger-"));
    try {
      test(join(dir, "experiment-ledger.json"));
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  };

  it("reserves the worst case to disk BEFORE the spend, and settles to the actual", () => {
    withLedger((path) => {
      const reservation = reserveExperimentSpend(
        { kind: "benchmark", runId: "r3", maxExposureUsd: 16, at: "2026-08-09T00:00:00Z" },
        path,
      );
      expect(reservation.allowed).toBe(true);
      // The reservation is on disk immediately: a crash cannot unbook it.
      expect(committedSpendUsd(loadExperimentLedger(path))).toBeCloseTo(16, 6);

      const settlement = settleExperimentSpend(reservation.entryId!, 1.4, "2026-08-09T01:00:00Z", path);
      expect(settlement.settled).toBe(true);
      expect(committedSpendUsd(loadExperimentLedger(path))).toBeCloseTo(1.4, 6);
    });
  });

  it("REFUSES a reservation that could carry committed spend past the ceiling", () => {
    withLedger((path) => {
      // 3 x $16 = $48 committed. A fourth $16 worst case would break $50.
      for (let index = 0; index < 3; index += 1) {
        expect(
          reserveExperimentSpend(
            { kind: "benchmark", runId: `r${index}`, maxExposureUsd: 16, at: "t" },
            path,
          ).allowed,
        ).toBe(true);
      }
      const fourth = reserveExperimentSpend(
        { kind: "benchmark", runId: "r-too-far", maxExposureUsd: 16, at: "t" },
        path,
      );
      expect(fourth.allowed).toBe(false);
      expect(fourth.reason).toContain("BLOCKED by the experiment budget");
      // And the refusal booked nothing.
      expect(loadExperimentLedger(path).entries).toHaveLength(3);
    });
  });

  it("keeps an unknown actual booked at its maximum — unknown settles conservative", () => {
    withLedger((path) => {
      const reservation = reserveExperimentSpend(
        { kind: "benchmark", runId: "r3", maxExposureUsd: 16, at: "t" },
        path,
      );
      const settlement = settleExperimentSpend(reservation.entryId!, null, "t2", path);
      expect(settlement.settled).toBe(false);
      expect(committedSpendUsd(loadExperimentLedger(path))).toBeCloseTo(16, 6);
    });
  });

  it("carries r2's historical spend separately and never charges it to the new budget", () => {
    withLedger((path) => {
      const ledger = loadExperimentLedger(path);
      expect(ledger.historical).toHaveLength(1);
      expect(ledger.historical[0].runId).toContain("--r2");
      expect(ledger.historical[0].countsAgainstBudget).toBe(false);
      expect(committedSpendUsd(ledger)).toBe(0);
    });
  });

  it("refuses an operation with no stated worst case", () => {
    withLedger((path) => {
      const reservation = reserveExperimentSpend(
        { kind: "smoke", maxExposureUsd: Number.POSITIVE_INFINITY, at: "t" },
        path,
      );
      expect(reservation.allowed).toBe(false);
      expect(reservation.reason).toContain("worst case is unknown");
    });
  });
});

// ===========================================================================
// The reporter's colors must not blind the count
// ===========================================================================

describe("parseTestCount vs ANSI-colored reporter output", () => {
  it("reads the count through the exact escape-code shape all five valid rounds produced", () => {
    // The escape-code shape of r5's persisted acceptance outputTail: vitest
    // colors its summary even into a pipe, and a whitespace pattern does not
    // match an escape sequence. The old parser read NULL from output that
    // plainly said "Tests 50 passed (50)" and failed the criterion on every run.
    const esc = String.fromCharCode(27);
    const colored = [
      `${esc}[2m Test Files ${esc}[22m ${esc}[1m${esc}[32m4 passed${esc}[39m${esc}[22m${esc}[90m (4)${esc}[39m`,
      `${esc}[2m      Tests ${esc}[22m ${esc}[1m${esc}[32m50 passed${esc}[39m${esc}[22m${esc}[90m (50)${esc}[39m`,
    ].join(String.fromCharCode(10));
    expect(parseTestCount(colored)).toBe(50);
  });

  it("still reads plain output", () => {
    expect(parseTestCount("Tests  51 passed (51)")).toBe(51);
  });
});
