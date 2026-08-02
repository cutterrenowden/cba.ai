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
  it("collects the profiler's findings and every plan's policy reroutes", () => {
    const base = analysis();
    const withSignals: AnalysisResponse = {
      ...base,
      sensitivityFindings: [
        {
          key: "PORT-101",
          title: "Auth migration",
          declared: "none",
          assessed: "medium",
          evidence: [],
          rationale: "Labeled security.",
        },
      ],
      scenarioSet: {
        ...base.scenarioSet,
        candidates: base.scenarioSet.candidates.map((candidate) =>
          candidate.id === "balanced_hybrid@1"
            ? { ...candidate, policyReroutedPacketIds: ["PORT-102"] }
            : candidate,
        ),
      },
    };
    expect([...securityLabeledIds(withSignals)].sort()).toEqual(["PORT-101", "PORT-102"]);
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
