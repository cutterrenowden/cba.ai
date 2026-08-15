/**
 * E2 MINI-PROGRAM — the frozen program definition for the bridge experiment.
 *
 * ===========================================================================
 * WHAT THIS IS
 * ===========================================================================
 *
 * E2 (consolidated report §15; round4/agent-B-crosshorizon.md minimum
 * experiment 2) runs a small PROGRAM of real backlog items end-to-end —
 * spec authoring, agent execution, human review, merge — to measure the
 * quantities single-task benchmarks structurally cannot contain: N for
 * unfrozen items, spec-authoring time, rework (q, f), review bottleneck
 * behaviour, integration overhead, and cross-item correlation.
 *
 * The items below are REAL: each is a genuine, currently-open gap in this
 * repository's measurement harness, named by the calibration phase itself
 * (per-request timestamps and failure capture are called out in the
 * consolidated report §15 as "harness work, free"). Executing the program
 * is what needs the owner grant; DEFINING it, validating its DAG, and
 * dry-running its acceptance commands is free and done here.
 *
 * This file is data plus validators. Nothing here calls a model, spends a
 * slot, or touches production planning code. The experiment design that
 * consumes it: docs/review/2026-08-15-calibration-phase/overnight/E2-mini-program.md.
 */
import { z } from "zod";

import { REWORK_FRACTION_BASES } from "./review-observation";

export const E2_PROGRAM_ID = "e2-mini-program-v1" as const;

// ---------------------------------------------------------------------------
// Schemas
// ---------------------------------------------------------------------------

const isoDateTime = z.string().datetime({ offset: true });

export const AcceptanceCriterionSchema = z
  .object({
    id: z.string().min(1),
    description: z.string().min(1),
    /**
     * A runnable check, or null for evaluator-only criteria. Single plain
     * command — no shell operators — so it can be parsed and existence-
     * checked for free before any spend.
     */
    command: z.string().min(1).nullable(),
  })
  .strict();

export const ProgramItemSchema = z
  .object({
    id: z.string().regex(/^e2-i[1-8]$/),
    title: z.string().min(1),
    /** Who executes the item. Program needs both classes present. */
    owner: z.enum(["human", "ai"]),
    /** Human review gate before merge (review-required class). */
    reviewRequired: z.boolean(),
    /** Integrates other items' outputs (integration class). */
    integration: z.boolean(),
    dependsOn: z.array(z.string().regex(/^e2-i[1-8]$/)),
    /** What the item is, in enough detail to author the real spec from. */
    summary: z.string().min(1),
    /** Files/areas the item is expected to touch (scope declaration). */
    targetAreas: z.array(z.string().min(1)).min(1),
    /** Declared size, ordinal prior only (G1: declared, unverifiable). */
    declaredEffortHours: z.number().positive().max(16),
    acceptanceCriteria: z.array(AcceptanceCriterionSchema).min(1),
  })
  .strict();

export const ProgramSchema = z
  .object({
    programId: z.literal(E2_PROGRAM_ID),
    repositoryId: z.literal("cba-ai-layer1"),
    items: z.array(ProgramItemSchema).min(5).max(10),
    /** Program-level integration acceptance, beyond any single item. */
    programAcceptance: z.array(AcceptanceCriterionSchema).min(1),
  })
  .strict();

export type ProgramItem = z.infer<typeof ProgramItemSchema>;
export type Program = z.infer<typeof ProgramSchema>;

/**
 * Per-item measurement row — the E2 extension of the corpus row. One row
 * per program item; agent-side consumption stays in benchmark records
 * (linked by runId), review-side measurements stay in the review corpus
 * (linked by observation id). This row carries what NEITHER contains: the
 * human program-level quantities.
 */
export const ProgramItemMeasurementSchema = z
  .object({
    programId: z.literal(E2_PROGRAM_ID),
    itemId: z.string().regex(/^e2-i[1-8]$/),
    /** synthetic_example rows exercise tooling; measured rows are the experiment. */
    evidenceClass: z.enum(["measured_item", "synthetic_example"]),
    /** HUMAN-ENTRY: minutes to turn the backlog intention into a frozen executable spec. */
    specAuthoringMinutes: z.number().min(0).max(2400),
    specFrozenAt: isoDateTime,
    /** Benchmark record runIds for every agent attempt on this item (empty for human items). */
    agentRunIds: z.array(z.string().min(1)),
    /** Review-corpus observation ids (repositoryId#pr-N) for this item's PRs. */
    reviewObservationIds: z.array(z.string().min(1)),
    /** Attempt-based work-item model: total attempts before terminal state. */
    attempts: z.number().int().min(1).max(20),
    /** Fraction of item implementation tokens spent after first review feedback. Null iff basis unavailable. */
    reworkTokenFraction: z.number().min(0).max(1).nullable(),
    reworkFractionBasis: z.enum(REWORK_FRACTION_BASES),
    /** HUMAN-ENTRY: human minutes on merge conflicts / integration for this item. */
    integrationMinutes: z.number().min(0).max(2400),
    startedAt: isoDateTime,
    /** Terminal timestamp; the program has no open-ended items — abandonment is a terminal outcome. */
    endedAt: isoDateTime,
    outcome: z.enum(["merged", "abandoned", "descoped"]),
    notes: z.string().max(2000).optional(),
  })
  .strict()
  .superRefine((row, ctx) => {
    if (Date.parse(row.endedAt) < Date.parse(row.startedAt)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["endedAt"],
        message: "endedAt precedes startedAt",
      });
    }
    if ((row.reworkTokenFraction === null) !== (row.reworkFractionBasis === "unavailable")) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["reworkFractionBasis"],
        message: "reworkTokenFraction and its basis must agree about availability",
      });
    }
  });

export type ProgramItemMeasurement = z.infer<typeof ProgramItemMeasurementSchema>;

// ---------------------------------------------------------------------------
// Validators (the free dry-run)
// ---------------------------------------------------------------------------

/** Cycle/reference check. Returns human-readable issues; empty = sound DAG. */
export function validateProgramDag(program: Program): string[] {
  const issues: string[] = [];
  const ids = new Set(program.items.map((item) => item.id));
  if (ids.size !== program.items.length) issues.push("duplicate item ids");
  for (const item of program.items) {
    for (const dep of item.dependsOn) {
      if (!ids.has(dep)) issues.push(`${item.id} depends on unknown item ${dep}`);
      if (dep === item.id) issues.push(`${item.id} depends on itself`);
    }
  }
  // Kahn topological sort; leftovers = cycle members.
  const inDegree = new Map<string, number>();
  for (const item of program.items) inDegree.set(item.id, 0);
  for (const item of program.items) {
    for (const dep of item.dependsOn) {
      if (ids.has(dep)) inDegree.set(item.id, (inDegree.get(item.id) ?? 0) + 1);
    }
  }
  const queue = program.items.filter((item) => (inDegree.get(item.id) ?? 0) === 0).map((i) => i.id);
  const done = new Set<string>();
  while (queue.length > 0) {
    const id = queue.shift() as string;
    done.add(id);
    for (const item of program.items) {
      if (!item.dependsOn.includes(id) || done.has(item.id)) continue;
      inDegree.set(item.id, (inDegree.get(item.id) ?? 1) - 1);
      if ((inDegree.get(item.id) ?? 0) === 0) queue.push(item.id);
    }
  }
  if (done.size !== program.items.length) {
    const cycle = program.items.map((i) => i.id).filter((id) => !done.has(id));
    issues.push(`cycle involving: ${cycle.join(", ")}`);
  }
  return issues;
}

/** One topological order (dependencies first). Throws on a cyclic program. */
export function topologicalOrder(program: Program): string[] {
  const issues = validateProgramDag(program);
  if (issues.length > 0) throw new Error(`not a DAG: ${issues.join("; ")}`);
  const order: string[] = [];
  const placed = new Set<string>();
  const remaining = [...program.items];
  while (remaining.length > 0) {
    const ready = remaining.findIndex((item) => item.dependsOn.every((dep) => placed.has(dep)));
    const [item] = remaining.splice(ready, 1);
    order.push(item.id);
    placed.add(item.id);
  }
  return order;
}

/**
 * Plain-command parser for acceptance dry-runs: refuses shell operators so
 * a criterion is one auditable invocation, and returns argv tokens.
 */
export function parseAcceptanceCommand(command: string): string[] {
  if (/[|&;<>`$\\]/.test(command)) {
    throw new Error(`acceptance command contains shell operators; one plain command only: ${command}`);
  }
  const tokens = command.trim().split(/\s+/);
  if (tokens.length === 0 || tokens[0] === "") throw new Error("empty acceptance command");
  return tokens;
}

export interface ClassCoverage {
  humanOwned: string[];
  aiSuitable: string[];
  reviewRequired: string[];
  integration: string[];
}

export function classCoverage(program: Program): ClassCoverage {
  return {
    humanOwned: program.items.filter((i) => i.owner === "human").map((i) => i.id),
    aiSuitable: program.items.filter((i) => i.owner === "ai").map((i) => i.id),
    reviewRequired: program.items.filter((i) => i.reviewRequired).map((i) => i.id),
    integration: program.items.filter((i) => i.integration).map((i) => i.id),
  };
}

// ---------------------------------------------------------------------------
// THE PROGRAM — eight real backlog items on this repository
// ---------------------------------------------------------------------------

const TEST_EVALS = "pnpm --filter @cba/evals run test";
const BUILD_EVALS = "pnpm --filter @cba/evals run build";
const BUILD_ALL = "pnpm -r build";

export const E2_PROGRAM: Program = {
  programId: E2_PROGRAM_ID,
  repositoryId: "cba-ai-layer1",
  items: [
    {
      id: "e2-i1",
      title: "Per-request wall-clock timestamps in benchmark telemetry",
      owner: "ai",
      reviewRequired: true,
      integration: false,
      dependsOn: [],
      summary:
        "Record a wall-clock timestamp per implementer API request in benchmark session telemetry, so the latency law (1.90 s/req + 115 tok/s, fitted on totals) becomes a per-request fit and the hours link stops being a totals-level inference. Named as a harness gap by round2/agent-A-revision.md (A5) and consolidated report §15.",
      targetAreas: ["packages/evals/src/benchmark/runner.ts", "packages/evals/src/benchmark/telemetry.ts"],
      declaredEffortHours: 3,
      acceptanceCriteria: [
        { id: "e2-i1-a1", description: "unit tests cover the new per-request timing fields, including absent-timestamp fallbacks", command: TEST_EVALS },
        { id: "e2-i1-a2", description: "package typechecks", command: BUILD_EVALS },
        { id: "e2-i1-a3", description: "recorded fixtures show monotonically non-decreasing per-request timestamps", command: null },
      ],
    },
    {
      id: "e2-i2",
      title: "Failure-outcome capture in the benchmark record contract path",
      owner: "ai",
      reviewRequired: false,
      integration: false,
      dependsOn: [],
      summary:
        "A failed or aborted execution currently leaves no measured row; P(failure) is unfittable (14/14 succeeded; rule-of-three bound <=0.21). Capture terminal failures as first-class outcomes with partial usage attached, so the failure branch stops being a pure reserve. Consolidated report §11/§15.",
      targetAreas: ["packages/evals/src/benchmark/store.ts", "packages/evals/src/benchmark/validity.ts"],
      declaredEffortHours: 3,
      acceptanceCriteria: [
        { id: "e2-i2-a1", description: "tests: a failed run produces a measured-failure record that the validity gate classifies, not silence", command: TEST_EVALS },
        { id: "e2-i2-a2", description: "package typechecks", command: BUILD_EVALS },
      ],
    },
    {
      id: "e2-i3",
      title: "Review-corpus rows as calibration LEVEL observations",
      owner: "ai",
      reviewRequired: false,
      integration: false,
      dependsOn: [],
      summary:
        "Wire review-corpus-v1.json (E1 schema, shipped) into buildCalibrationDataset as LEVEL-only observations for review service time and rework fraction, with the same synthetic-exclusion and provenance discipline as benchmark rows.",
      targetAreas: ["packages/evals/src/calibration/observations.ts", "packages/evals/src/calibration/prototype/review-corpus.ts"],
      declaredEffortHours: 2,
      acceptanceCriteria: [
        { id: "e2-i3-a1", description: "tests: measured review rows produce level observations; synthetic rows are filtered, not down-weighted", command: TEST_EVALS },
        { id: "e2-i3-a2", description: "package typechecks", command: BUILD_EVALS },
      ],
    },
    {
      id: "e2-i4",
      title: "Per-link ratio ledger in benchmark-compare output",
      owner: "ai",
      reviewRequired: true,
      integration: false,
      dependsOn: ["e2-i1"],
      summary:
        "Emit the mandatory per-link predicted/actual ratio ledger (N, tokens/request, output/request, cost identity, hours) on every comparison, per the recommended architecture (consolidated report §9). Depends on per-request timing so the hours link reports measured latency, not a back-derived ratio.",
      targetAreas: ["packages/evals/scripts/benchmark-compare.ts", "packages/evals/src/benchmark/comparison-view.ts"],
      declaredEffortHours: 4,
      acceptanceCriteria: [
        { id: "e2-i4-a1", description: "tests: ledger rows reproduce known ratios on fixture records; divergence widens bands rather than resolving silently", command: TEST_EVALS },
        { id: "e2-i4-a2", description: "package typechecks", command: BUILD_EVALS },
      ],
    },
    {
      id: "e2-i5",
      title: "Calibration corpus v3 builder (timing + failure columns)",
      owner: "ai",
      reviewRequired: false,
      integration: true,
      dependsOn: ["e2-i1", "e2-i2"],
      summary:
        "Extend the corpus builder to emit corpus-v3 with per-request timing summaries and failure rows, as a NEW version (corpus files immutable). Integrates i1 and i2 outputs; v2 rows must reproduce byte-identically under the v3 builder minus the new columns.",
      targetAreas: ["packages/evals/scripts/calibration-corpus.ts", "packages/evals/results/calibration/"],
      declaredEffortHours: 3,
      acceptanceCriteria: [
        { id: "e2-i5-a1", description: "tests: v3 builder round-trips v2 columns unchanged; new columns validated", command: TEST_EVALS },
        { id: "e2-i5-a2", description: "package typechecks", command: BUILD_EVALS },
      ],
    },
    {
      id: "e2-i6",
      title: "Regime-sentinel freeze command (E5 wiring, free half)",
      owner: "ai",
      reviewRequired: false,
      integration: false,
      dependsOn: [],
      summary:
        "Command that detects an agent/model version change, freezes the sentinel task rerun (frozen forecast, no execution), and prints the authorization request it would need — the free half of E5; the paid rerun stays owner-gated.",
      targetAreas: ["packages/evals/scripts/", "packages/evals/src/calibration/prototype/"],
      declaredEffortHours: 2,
      acceptanceCriteria: [
        { id: "e2-i6-a1", description: "tests: version-change detection and freeze output are deterministic; no paid path exists in the command", command: TEST_EVALS },
        { id: "e2-i6-a2", description: "package typechecks", command: BUILD_EVALS },
      ],
    },
    {
      id: "e2-i7",
      title: "Repository #3 wiring specification (E3 preparation)",
      owner: "human",
      reviewRequired: false,
      integration: false,
      dependsOn: [],
      summary:
        "Author the scan/pin/task/acceptance specification for a third measured repository (breaks the C2d-vs-C6 tie and the LOREPO blindness; consolidated report §15 calls it cheap and blocking). Human-owned so spec-authoring time — the corpus's invisible precondition — is itself measured.",
      targetAreas: ["docs/", "packages/evals/src/benchmark/repositories.ts"],
      declaredEffortHours: 2,
      acceptanceCriteria: [
        { id: "e2-i7-a1", description: "spec names repository, pin, toolchain commands, task statement, and command-checkable acceptance, in Experiment-4 preregistration style", command: null },
      ],
    },
    {
      id: "e2-i8",
      title: "Telemetry contract integration and end-to-end dry-run",
      owner: "ai",
      reviewRequired: true,
      integration: true,
      dependsOn: ["e2-i1", "e2-i2", "e2-i5"],
      summary:
        "Unify i1/i2/i5 schema additions behind one benchmark-contract version bump; run the full free pipeline (freeze on synthetic fixture, record synthetic outcome, build corpus-v3 in a sandbox dir) to prove the pieces compose. The program's integration item: its cost is the integration overhead measurement.",
      targetAreas: ["packages/contracts/src/benchmark.ts", "packages/evals/src/benchmark/"],
      declaredEffortHours: 4,
      acceptanceCriteria: [
        { id: "e2-i8-a1", description: "workspace-wide build passes with the contract bump", command: BUILD_ALL },
        { id: "e2-i8-a2", description: "evals suite green including the new end-to-end dry-run test", command: TEST_EVALS },
      ],
    },
  ],
  programAcceptance: [
    { id: "e2-p-a1", description: "all items terminal (merged, or abandoned/descoped with the measurement row saying so); no silent scope shortfall — delivered scope is a first-class output", command: null },
    { id: "e2-p-a2", description: "workspace builds clean at the program's final merge commit", command: BUILD_ALL },
    { id: "e2-p-a3", description: "evals suite green at the program's final merge commit", command: TEST_EVALS },
    { id: "e2-p-a4", description: "one ProgramItemMeasurement row per item, one review-corpus row per reviewed PR, and benchmark records for every agent attempt — the measurement is the deliverable", command: null },
  ],
};
