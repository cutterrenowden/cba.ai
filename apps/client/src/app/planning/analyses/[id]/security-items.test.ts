import { describe, expect, it } from "vitest";
import {
  AnalysisResponseSchema,
  loadFixture,
  type AnalysisResponse,
  type PublicExecutionPlan,
} from "@cba/contracts";

import { deferredSecurityIds, securityLabeledIds } from "./security-items";

function analysis(): AnalysisResponse {
  const fixture = loadFixture<{ schemaVersion: string; data: unknown }>("analysis-success");
  return AnalysisResponseSchema.parse(fixture.data);
}

function plan(id = "balanced_hybrid@0.7"): PublicExecutionPlan {
  return analysis().scenarioSet.candidates.find((candidate) => candidate.id === id)!;
}

describe("securityLabeledIds", () => {
  /** The fixture with a profiler finding plus a plan-side policy reason. */
  function withSignals(
    planOverrides: Partial<PublicExecutionPlan>,
    findingKey = "PORT-103",
  ): AnalysisResponse {
    const base = analysis();
    return {
      ...base,
      sensitivityFindings: [
        {
          key: findingKey,
          title: "Usage dashboard",
          declared: "none",
          assessed: "medium",
          evidence: [],
          rationale: "Labeled security.",
        },
      ],
      scenarioSet: {
        ...base.scenarioSet,
        candidates: base.scenarioSet.candidates.map((candidate) =>
          candidate.id === "ai_heavy@1" ? { ...candidate, ...planOverrides } : candidate,
        ),
      },
    };
  }

  it("collects the profiler's findings and every plan's policy-owned work", () => {
    // PORT-101 is the fixture's only entirely human-owned item — the shape a
    // policy-restricted item actually has.
    expect(
      [
        ...securityLabeledIds(
          withSignals({ humanOwnershipReasons: { "PORT-101": "policy_restricted" } }),
        ),
      ].sort(),
    ).toEqual(["PORT-101", "PORT-103"]);
  });

  it("sees policy-owned work that no reroute recorded", () => {
    // `policyReroutedPacketIds` lists only work AI would OTHERWISE have
    // built, so a restricted item that also scores low on AI suitability
    // never appeared in it — and was invisible to every surface reading it.
    const set = securityLabeledIds(
      withSignals({
        policyReroutedPacketIds: [],
        humanOwnershipReasons: { "PORT-101": "policy_restricted" },
      }),
    );
    expect(set.has("PORT-101")).toBe(true);
  });

  it("does not treat work kept human on suitability alone as security-labeled", () => {
    const set = securityLabeledIds(
      withSignals({
        policyReroutedPacketIds: [],
        humanOwnershipReasons: { "PORT-101": "low_ai_suitability" },
      }),
    );
    expect(set.has("PORT-101")).toBe(false);
  });

  it("is empty when nothing was flagged", () => {
    expect(securityLabeledIds(analysis()).size).toBe(0);
  });
});

describe("deferredSecurityIds", () => {
  const flagged = (): AnalysisResponse => ({
    ...analysis(),
    sensitivityFindings: [
      {
        key: "PORT-102",
        title: "Billing portal",
        declared: "none",
        assessed: "medium",
        evidence: [],
        rationale: "Labeled security.",
      },
    ],
  });

  it("names security work the recommended plan defers", () => {
    expect(
      deferredSecurityIds(flagged(), {
        ...plan(),
        scopePct: 0.7,
        deferredPacketIds: ["PORT-102", "PORT-103"],
      }),
    ).toEqual(["PORT-102"]);
  });

  it("is empty on a full-scope plan, which defers nothing", () => {
    expect(
      deferredSecurityIds(flagged(), {
        ...plan(),
        scopePct: 1,
        deferredPacketIds: ["PORT-102"],
      }),
    ).toEqual([]);
  });

  it("is empty when the deferred work is not security-labeled", () => {
    expect(
      deferredSecurityIds(flagged(), {
        ...plan(),
        scopePct: 0.7,
        deferredPacketIds: ["PORT-103"],
      }),
    ).toEqual([]);
  });

  it("is empty with no recommended plan", () => {
    expect(deferredSecurityIds(flagged(), null)).toEqual([]);
  });
});
