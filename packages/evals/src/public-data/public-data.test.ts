/**
 * The public-data registry and its gate.
 *
 * The most important assertion in this file is the boring one: NOTHING is
 * importable. If a future pass verifies a licence and this suite still reports
 * zero importable sources, the gate is stuck; if it reports a non-zero count
 * without anybody having read a licence, the gate has been bypassed.
 */
import { describe, expect, it } from "vitest";

import {
  PUBLIC_DATA_FIELDS,
  availabilityYieldsPerTaskValue,
  sourceImportBlockers,
  sourceIsImportable,
} from "@cba/contracts";

import {
  PUBLIC_DATA_SOURCES,
  VERIFICATION_STEPS,
  VERIFIED_ON,
  importableSources,
  publicDataSource,
  registryStatus,
  verificationStepsFor,
} from "./sources";
import { importPublicRuns, repositoryFromInstanceId, swebenchTrajectoryAdapter } from "./adapters";

describe("the source registry", () => {
  it("declares availability for every field, on every source", () => {
    for (const source of PUBLIC_DATA_SOURCES) {
      for (const field of PUBLIC_DATA_FIELDS) {
        expect(
          source.fieldAvailability[field],
          `${source.id} does not say whether it publishes ${field}`,
        ).toBeDefined();
      }
    }
  });

  it("records every source as read against its primary artifact", () => {
    for (const source of PUBLIC_DATA_SOURCES) {
      expect(source.license.verification, source.id).toBe("verified_from_primary_source");
      expect(source.metadataVerification, source.id).toBe("verified_from_primary_source");
    }
  });

  it("makes nothing importable, and says so in the registry's own claim", () => {
    expect(importableSources()).toEqual([]);
    const status = registryStatus();
    expect(status.importableCount).toBe(0);
    expect(status.verifiedCount).toBe(status.sourceCount);
    expect(status.blockedCount).toBe(status.sourceCount);
    expect(status.claim).toContain("No public run has been imported");
    expect(status.claim).toContain(VERIFIED_ON);
  });

  it("keeps the importability predicate and its explanation in step", () => {
    // `sourceIsImportable` is DEFINED as "no blockers", so a new blocker
    // closes the gate without anybody remembering to update the predicate.
    for (const source of PUBLIC_DATA_SOURCES) {
      expect(sourceIsImportable(source), source.id).toBe(
        sourceImportBlockers(source).length === 0,
      );
      expect(sourceIsImportable(source), source.id).toBe(false);
    }
  });

  it("blocks two sources on licence and content, and two on content alone", () => {
    // The distinction is the finding. swe-agent and openhands are MIT and
    // verified — and publish no runs, so a licence-only gate would have opened
    // for a source with nothing behind it.
    const undeclared = ["swe-bench", "swe-bench-verified", "aider-polyglot-leaderboard"];
    for (const id of undeclared) {
      expect(publicDataSource(id).license.permitsReuse, id).toBeNull();
    }
    expect(publicDataSource("swe-bench-experiments").license.permitsReuse).toBe(false);
    for (const id of ["swe-agent", "openhands"]) {
      const source = publicDataSource(id);
      expect(source.license.identifier, id).toBe("MIT");
      expect(source.license.permitsReuse, id).toBe(true);
      // Permissively licensed, and still blocked — on content.
      expect(sourceIsImportable(source), id).toBe(false);
      expect(sourceImportBlockers(source).join(" "), id).toContain("total_tokens is absent");
    }
  });

  it("refuses a leaderboard aggregate as a per-task label", () => {
    const aider = publicDataSource("aider-polyglot-leaderboard");
    expect(aider.fieldAvailability.cost).toBe("aggregate_only");
    expect(availabilityYieldsPerTaskValue("aggregate_only")).toBe(false);
    expect(sourceImportBlockers(aider).join(" ")).toContain("per-task token label cannot be produced");
    expect(aider.adapterBlockedReason).toContain("PERMANENTLY blocked");
  });

  it("separates same-agent from different-agent evidence", () => {
    for (const source of PUBLIC_DATA_SOURCES) {
      expect(["public_same_agent", "public_different_agent"]).toContain(source.evidenceTier);
    }
    // Nothing in the registry is same-agent today: no public corpus of Claude
    // Code sessions against pinned commits is registered, and claiming one
    // would be the single most consequential mislabelling available here.
    expect(PUBLIC_DATA_SOURCES.filter((s) => s.evidenceTier === "public_same_agent")).toEqual([]);
  });

  it("records what was read for every source, with no exceptions", () => {
    for (const source of PUBLIC_DATA_SOURCES) {
      expect(verificationStepsFor(source.id).length, source.id).toBeGreaterThan(0);
    }
  });

  it("records a FINDING beside every document read, not just a to-do", () => {
    for (const step of VERIFICATION_STEPS) {
      expect(step.url).toMatch(/^https:\/\//);
      expect(step.establishes.length).toBeGreaterThan(20);
      expect(step.finding.length, step.url).toBeGreaterThan(20);
    }
  });

  it("keeps the finding for a URL that stopped resolving", () => {
    // A 404 is an answer. Dropping the step would lose the fact that the
    // registry's earlier claim about OpenHands evaluation output pointed at a
    // path that no longer exists.
    const openhands = verificationStepsFor("openhands");
    expect(openhands.some((step) => step.finding.includes("404"))).toBe(true);
  });
});

describe("import adapters", () => {
  const raw = {
    "django__django-11099": {
      resolved: true,
      info: {
        model_stats: {
          tokens_sent: 1_200_000,
          tokens_received: 30_000,
          api_calls: 24,
          instance_cost: 3.9,
        },
      },
      trajectory: [{ role: "assistant" }],
    },
    "sympy__sympy-20590": {
      resolved: false,
      info: { model_stats: { tokens_sent: 400_000, tokens_received: 9_000, api_calls: 12 } },
    },
    "astropy__astropy-12907": {
      // No usage at all. Must be skipped, not imported as zero tokens.
      resolved: true,
      info: {},
    },
    "requests__requests-1142": {
      // No resolution flag. Must be skipped, not inferred as failed.
      info: { model_stats: { tokens_sent: 100, tokens_received: 10 } },
    },
  };

  const context = { importedAt: "2026-08-04T00:00:00Z", agentFramework: "swe-agent", modelId: "x" };

  it("refuses to import from an unverified source even though the adapter works", () => {
    const result = importPublicRuns("swe-bench-experiments", raw, context);
    expect(result.records).toEqual([]);
    expect(result.refusals.join(" ")).toContain("not importable");
    expect(result.refusals.join(" ")).toContain("An adapter for this shape EXISTS and is tested");
  });

  it("parses the shape it was written for", () => {
    const records = swebenchTrajectoryAdapter.parse(raw, context);
    expect(records.map((r) => r.taskId)).toEqual([
      "django__django-11099",
      "sympy__sympy-20590",
    ]);
    const django = records[0];
    expect(django.outcome.totalTokens).toBe(1_230_000);
    expect(django.outcome.turnCount).toBe(24);
    expect(django.outcome.costUsd).toBe(3.9);
    expect(django.outcome.resolved).toBe(true);
    expect(django.repositoryName).toBe("django/django");
    expect(django.evidenceTier).toBe("public_different_agent");
  });

  it("skips a run with no usage rather than importing a zero-token execution", () => {
    const records = swebenchTrajectoryAdapter.parse(raw, context);
    expect(records.find((r) => r.taskId === "astropy__astropy-12907")).toBeUndefined();
  });

  it("skips a run with no resolution flag rather than inferring failure from omission", () => {
    const records = swebenchTrajectoryAdapter.parse(raw, context);
    expect(records.find((r) => r.taskId === "requests__requests-1142")).toBeUndefined();
  });

  it("leaves cache categories absent rather than zero", () => {
    const [django] = swebenchTrajectoryAdapter.parse(raw, context);
    expect(django.outcome.tokensByType?.uncachedInput).toBe(1_200_000);
    expect(django.outcome.tokensByType?.output).toBe(30_000);
    expect(django.outcome.tokensByType?.cachedRead).toBeUndefined();
    expect(django.outcome.tokensByType?.cacheWrite).toBeUndefined();
    expect(django.notes?.join(" ")).toContain("ABSENT, not zero");
  });

  it("records what the source did not publish", () => {
    const [, sympy] = swebenchTrajectoryAdapter.parse(raw, context);
    expect(sympy.outcome.absentFields).toContain("cost");
    expect(sympy.outcome.absentFields).toContain("agent_hours");
    expect(sympy.outcome.absentFields).toContain("commit");
    expect(sympy.outcome.absentFields).not.toContain("turn_count");
  });

  it("puts every attempt at one task in one repetition group", () => {
    const records = swebenchTrajectoryAdapter.parse(raw, context);
    expect(records[0].repetitionGroupId).toBe("swe-bench-experiments:django__django-11099");
  });

  it("recovers a repository from an instance id and gives up rather than guessing", () => {
    expect(repositoryFromInstanceId("django__django-11099")).toBe("django/django");
    expect(repositoryFromInstanceId("scikit-learn__scikit-learn-13496")).toBe(
      "scikit-learn/scikit-learn",
    );
    expect(repositoryFromInstanceId("not-an-instance-id")).toBeUndefined();
  });

  it("marks everything it imports as unverified, so a record carries its own provenance", () => {
    for (const record of swebenchTrajectoryAdapter.parse(raw, context)) {
      expect(record.verification).toBe("unverified_model_knowledge");
    }
  });
});
