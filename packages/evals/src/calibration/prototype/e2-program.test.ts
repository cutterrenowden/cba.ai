/**
 * E2 mini-program dry-run — the FREE verification the design doc promises:
 * the program definition validates, the DAG is acyclic with a topological
 * order, every class is populated, and every acceptance command parses and
 * references a script that actually exists. No model is invoked anywhere.
 *
 * Measurement-row examples here are SYNTHETIC (evidenceClass
 * "synthetic_example") — authored to exercise the schema, never real data.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import {
  E2_PROGRAM,
  ProgramItemMeasurementSchema,
  ProgramSchema,
  classCoverage,
  parseAcceptanceCommand,
  topologicalOrder,
  validateProgramDag,
  type Program,
} from "./e2-program";

const PACKAGE_ROOT = join(__dirname, "..", "..", "..");
const REPO_ROOT = join(PACKAGE_ROOT, "..", "..");

describe("E2 program definition", () => {
  it("validates against the program schema (5-10 items, closed shapes)", () => {
    const parsed = ProgramSchema.safeParse(E2_PROGRAM);
    expect(parsed.success).toBe(true);
    expect(E2_PROGRAM.items.length).toBe(8);
  });

  it("is a DAG: no cycles, no unknown dependencies, and a topological order exists", () => {
    expect(validateProgramDag(E2_PROGRAM)).toEqual([]);
    const order = topologicalOrder(E2_PROGRAM);
    expect(order).toHaveLength(8);
    const position = new Map(order.map((id, index) => [id, index]));
    for (const item of E2_PROGRAM.items) {
      for (const dep of item.dependsOn) {
        expect(position.get(dep)!).toBeLessThan(position.get(item.id)!);
      }
    }
  });

  it("covers every item class the experiment needs", () => {
    const coverage = classCoverage(E2_PROGRAM);
    expect(coverage.humanOwned.length).toBeGreaterThanOrEqual(1);
    expect(coverage.aiSuitable.length).toBeGreaterThanOrEqual(5);
    expect(coverage.reviewRequired.length).toBeGreaterThanOrEqual(2);
    expect(coverage.integration.length).toBeGreaterThanOrEqual(2);
    // The integration measurement needs an item that actually integrates others.
    const integrationItems = E2_PROGRAM.items.filter((item) => item.integration);
    expect(integrationItems.some((item) => item.dependsOn.length >= 2)).toBe(true);
  });

  it("gives every AI item at least one command-checkable acceptance criterion", () => {
    for (const item of E2_PROGRAM.items) {
      if (item.owner !== "ai") continue;
      expect(
        item.acceptanceCriteria.some((criterion) => criterion.command !== null),
        `${item.id} needs a runnable acceptance check`,
      ).toBe(true);
    }
  });

  it("has program-level acceptance including at least one runnable command", () => {
    expect(E2_PROGRAM.programAcceptance.length).toBeGreaterThanOrEqual(3);
    expect(E2_PROGRAM.programAcceptance.some((criterion) => criterion.command !== null)).toBe(true);
  });
});

describe("acceptance command dry-run (free)", () => {
  const allCommands = [
    ...E2_PROGRAM.items.flatMap((item) => item.acceptanceCriteria),
    ...E2_PROGRAM.programAcceptance,
  ]
    .map((criterion) => criterion.command)
    .filter((command): command is string => command !== null);

  it("every command parses as one plain invocation (no shell operators)", () => {
    for (const command of allCommands) {
      const tokens = parseAcceptanceCommand(command);
      expect(tokens.length).toBeGreaterThan(0);
      expect(tokens[0]).toBe("pnpm");
    }
  });

  it("every pnpm-filter script named by a command exists in @cba/evals package.json", () => {
    const packageJson = JSON.parse(readFileSync(join(PACKAGE_ROOT, "package.json"), "utf8")) as {
      scripts: Record<string, string>;
    };
    for (const command of allCommands) {
      const tokens = parseAcceptanceCommand(command);
      const runIndex = tokens.indexOf("run");
      if (tokens.includes("--filter") && runIndex >= 0) {
        const script = tokens[runIndex + 1];
        expect(packageJson.scripts[script], `script "${script}" from: ${command}`).toBeDefined();
      }
    }
  });

  it("workspace-recursive commands reference scripts the root workspace supports", () => {
    const rootPackageJson = JSON.parse(readFileSync(join(REPO_ROOT, "package.json"), "utf8")) as {
      scripts: Record<string, string>;
    };
    // "pnpm -r build" needs a root-visible build convention; the root defines it.
    expect(rootPackageJson.scripts.build).toBeDefined();
  });

  it("every target area names a path that exists in the repository", () => {
    for (const item of E2_PROGRAM.items) {
      for (const area of item.targetAreas) {
        expect(existsSync(join(REPO_ROOT, area)), `${item.id}: ${area}`).toBe(true);
      }
    }
  });

  it("rejects commands with shell operators", () => {
    expect(() => parseAcceptanceCommand("pnpm test && rm -rf /")).toThrow(/shell operators/);
    expect(() => parseAcceptanceCommand("pnpm test | tee log")).toThrow(/shell operators/);
  });
});

describe("DAG validator catches broken programs", () => {
  function withItems(mutate: (items: Program["items"]) => Program["items"]): Program {
    return { ...E2_PROGRAM, items: mutate(structuredClone(E2_PROGRAM.items)) };
  }

  it("detects an injected cycle", () => {
    const cyclic = withItems((items) => {
      items.find((item) => item.id === "e2-i1")!.dependsOn = ["e2-i8"];
      return items;
    });
    const issues = validateProgramDag(cyclic);
    expect(issues.some((issue) => issue.includes("cycle"))).toBe(true);
    expect(() => topologicalOrder(cyclic)).toThrow(/not a DAG/);
  });

  it("detects an unknown dependency", () => {
    const broken = withItems((items) => {
      items[0].dependsOn = ["e2-i9" as never];
      return items;
    });
    expect(ProgramSchema.safeParse(broken).success).toBe(false); // id pattern refuses e2-i9
  });
});

describe("ProgramItemMeasurementSchema", () => {
  const syntheticMeasurement = {
    programId: "e2-mini-program-v1" as const,
    itemId: "e2-i1",
    evidenceClass: "synthetic_example" as const,
    specAuthoringMinutes: 45,
    specFrozenAt: "2026-09-01T09:00:00Z",
    agentRunIds: ["cba-ai-layer1--e2-i1--r1"],
    reviewObservationIds: ["cba-ai-layer1#pr-9001"],
    attempts: 2,
    reworkTokenFraction: 0.25,
    reworkFractionBasis: "token_telemetry" as const,
    integrationMinutes: 10,
    startedAt: "2026-09-01T10:00:00Z",
    endedAt: "2026-09-03T16:00:00Z",
    outcome: "merged" as const,
    notes: "SYNTHETIC EXAMPLE — schema exercise only",
  };

  it("accepts a synthetic measurement row linked to a real program item", () => {
    const parsed = ProgramItemMeasurementSchema.safeParse(syntheticMeasurement);
    expect(parsed.success).toBe(true);
    expect(E2_PROGRAM.items.some((item) => item.id === syntheticMeasurement.itemId)).toBe(true);
  });

  it("rejects a row ending before it starts, and a rework fraction without a basis", () => {
    expect(
      ProgramItemMeasurementSchema.safeParse({
        ...syntheticMeasurement,
        endedAt: "2026-08-31T00:00:00Z",
      }).success,
    ).toBe(false);
    expect(
      ProgramItemMeasurementSchema.safeParse({
        ...syntheticMeasurement,
        reworkTokenFraction: null,
        reworkFractionBasis: "token_telemetry",
      }).success,
    ).toBe(false);
  });
});
