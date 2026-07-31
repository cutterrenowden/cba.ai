/**
 * Assumption presentation (audit BL-18 / register BLR-08): honest
 * provenance tags for engine cost assumptions, and per-work-item family
 * grouping. Metadata/formatting only — these tests also pin that no
 * numeric content is altered by grouping.
 */
import { describe, expect, it } from "vitest";

import {
  costAssumptionProvenance,
  groupAssumptions,
} from "./assumption-presentation";

describe("costAssumptionProvenance (BLR-08)", () => {
  it("tags configured heuristics as configured_assumption", () => {
    expect(
      costAssumptionProvenance(
        "AI cost for DEMO-1: 30k in / 15k out tokens per effort hour, retry factor 1.11 from model reliability 0.9.",
      ),
    ).toBe("configured_assumption");
    expect(
      costAssumptionProvenance("Intern effort on DEMO-2 multiplied by ramp factor 1.4."),
    ).toBe("configured_assumption");
    expect(
      costAssumptionProvenance("Review step on DEMO-3 uses fallback reviewer rate $120/h."),
    ).toBe("configured_assumption");
    expect(
      costAssumptionProvenance(
        "Rework of AI-generated work is priced at the human fix rate (reviewer rate, else fallback), not token rates: humans diagnose and fix agent output.",
      ),
    ).toBe("configured_assumption");
  });

  it("keeps genuinely derived figures as calculated", () => {
    expect(
      costAssumptionProvenance("Coordination overhead: k=0.05 across 4 people at avg $111/h."),
    ).toBe("calculated");
  });
});

describe("groupAssumptions (BL-18 family grouping)", () => {
  const aiCost = (id: string, rest = "30k in / 15k out tokens per effort hour, retry factor 1.11 from model reliability 0.9.") => ({
    text: `AI cost for ${id}: ${rest}`,
    provenance: "configured_assumption" as const,
  });

  it("collapses per-work-item AI-cost lines into one counted summary with detail", () => {
    const groups = groupAssumptions([aiCost("DEMO-1"), aiCost("DEMO-2"), aiCost("DEMO-3")]);
    expect(groups).toHaveLength(1);
    expect(groups[0].text).toBe(
      "AI cost for 3 work items: 30k in / 15k out tokens per effort hour, retry factor 1.11 from model reliability 0.9.",
    );
    expect(groups[0].count).toBe(3);
    expect(groups[0].items).toHaveLength(3);
    expect(groups[0].items?.[0]).toContain("DEMO-1");
  });

  it("never merges lines whose shared remainder differs (different retry factors)", () => {
    const groups = groupAssumptions([
      aiCost("DEMO-1"),
      aiCost("DEMO-2", "30k in / 15k out tokens per effort hour, retry factor 1.25 from model reliability 0.8."),
    ]);
    expect(groups).toHaveLength(2);
    expect(groups.every((group) => group.count === 1)).toBe(true);
  });

  it("keeps a single family line verbatim", () => {
    const groups = groupAssumptions([aiCost("DEMO-1")]);
    expect(groups).toHaveLength(1);
    expect(groups[0].text).toContain("DEMO-1");
    expect(groups[0].items).toBeUndefined();
  });

  it("still collapses identical non-family lines with a count", () => {
    const line = {
      text: "Missing context fact: org.deadlines (defaults applied, confidence lowered).",
      provenance: "configured_assumption" as const,
    };
    const groups = groupAssumptions([line, line]);
    expect(groups).toHaveLength(1);
    expect(groups[0].count).toBe(2);
    expect(groups[0].items).toBeUndefined();
    expect(groups[0].text).toBe(line.text);
  });

  it("is order-stable and leaves unrelated lines untouched", () => {
    const coordination = {
      text: "Coordination overhead: k=0.05 across 4 people at avg $111/h.",
      provenance: "calculated" as const,
    };
    const groups = groupAssumptions([coordination, aiCost("DEMO-1"), aiCost("DEMO-2")]);
    expect(groups[0]).toMatchObject({ text: coordination.text, count: 1 });
    expect(groups[1].count).toBe(2);
  });
});
