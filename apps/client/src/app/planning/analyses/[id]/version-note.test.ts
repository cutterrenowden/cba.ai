import { describe, expect, it } from "vitest";

import {
  compoundedLaborRateMultiplier,
  inputSources,
  inputSourceText,
  inputsUsedDelta,
  type InputsUsedSummary,
  type VersionChainEntry,
} from "./input-sources";
import { inheritedOverrideText, versionOverrideNote } from "./version-note";

/**
 * Pass-5 panel P1 (Engineering Manager). The fixture chain that produced
 * the finding: v4 declared a 6 h/week review capacity, v6 changed only
 * effort answers and a dependency — and v6's note listed only its own
 * changes, so the version looked like it ran on the workspace default.
 * (Recompute starts from the parent's stored inputs, so v4's declaration
 * was still the capacity v6 was evaluated against: its stored
 * capacityContext reads 6, not the workspace's 3.2.)
 */
const V1: VersionChainEntry = { id: "v1", parentId: null, overrides: null };
const V4: VersionChainEntry = {
  id: "v4",
  parentId: "v1",
  overrides: {
    reviewCapacityHoursPerWeek: 6,
    addDependencies: [{ itemKey: "ITEM-2", dependsOnKey: "ITEM-1" }],
    answersApplied: 1,
    answersRecorded: 1,
  },
};
const V6: VersionChainEntry = {
  id: "v6",
  parentId: "v4",
  overrides: {
    itemEffortHours: { "ITEM-1": 60, "ITEM-2": 80, "ITEM-3": 40, "ITEM-4": 50, "ITEM-5": 30, "ITEM-6": 40 },
    addDependencies: [{ itemKey: "ITEM-2", dependsOnKey: "ITEM-1" }],
    answersApplied: 2,
    answersRecorded: 1,
  },
};
const CHAIN = [V1, V4, V6];
const LABELS = { v1: "v1", v4: "v4", v6: "v6" };

describe("versionOverrideNote", () => {
  it("P1: discloses the review-capacity override v6 inherited from v4", () => {
    const note = versionOverrideNote({ analysis: V6, chain: CHAIN, versionLabels: LABELS });

    // What this version changed — unchanged wording, still complete.
    expect(note.changed).toEqual([
      "Answered effort estimates for 6 items",
      "1 confirmed dependency added",
      "2 saved answers applied",
      "1 answer recorded for reviewers (does not change the numbers)",
    ]);
    // ...and what it is running on but did not set.
    expect(note.inherited).toEqual([
      { text: "Review capacity 6 h/week (declared)", fromVersionLabel: "v4" },
    ]);
    expect(inheritedOverrideText(note.inherited[0])).toBe(
      "Review capacity 6 h/week (declared) (from v4)",
    );
  });

  it("does not repeat a setting this version declared itself", () => {
    const v7: VersionChainEntry = {
      id: "v7",
      parentId: "v6",
      overrides: { reviewCapacityHoursPerWeek: 2 },
    };
    const note = versionOverrideNote({
      analysis: v7,
      chain: [...CHAIN, v7],
      versionLabels: { ...LABELS, v7: "v7" },
    });
    expect(note.changed).toEqual(["Review capacity 2 h/week (declared)"]);
    expect(note.inherited.map((entry) => entry.text)).not.toContain(
      "Review capacity 6 h/week (declared)",
    );
    // The dependency and effort answers v6 declared ARE still in force.
    expect(note.inherited.map((entry) => entry.text)).toEqual([
      "Answered effort estimates for 6 items",
      "1 confirmed dependency added",
    ]);
  });

  it("never inherits per-version answer bookkeeping (the recompute recounts it)", () => {
    const bare: VersionChainEntry = { id: "x", parentId: "v4", overrides: { budgetUsd: 50_000 } };
    const note = versionOverrideNote({
      analysis: bare,
      chain: [...CHAIN, bare],
      versionLabels: { ...LABELS, x: "v5" },
    });
    const texts = note.inherited.map((entry) => entry.text);
    expect(texts).toContain("Review capacity 6 h/week (declared)");
    expect(texts.join(" ")).not.toMatch(/saved answer|answers recorded|answer recorded/);
  });

  it("reports the NEAREST declaration when several ancestors set the same thing", () => {
    const a: VersionChainEntry = { id: "a", parentId: null, overrides: { deadlineWeeks: 20 } };
    const b: VersionChainEntry = { id: "b", parentId: "a", overrides: { deadlineWeeks: 9 } };
    const c: VersionChainEntry = { id: "c", parentId: "b", overrides: { budgetUsd: 1000 } };
    const note = versionOverrideNote({
      analysis: c,
      chain: [a, b, c],
      versionLabels: { a: "v1", b: "v2", c: "v3" },
    });
    expect(note.inherited).toEqual([{ text: "Deadline 9 weeks", fromVersionLabel: "v2" }]);
  });

  it("stays empty for a first version and for a replay with no ancestor settings", () => {
    expect(versionOverrideNote({ analysis: V1, chain: CHAIN })).toEqual({
      changed: [],
      inherited: [],
    });
    const replay: VersionChainEntry = { id: "r", parentId: "v1", overrides: null };
    expect(versionOverrideNote({ analysis: replay, chain: [...CHAIN, replay] })).toEqual({
      changed: [],
      inherited: [],
    });
  });

  it("degrades safely when the ancestor is outside the fetched window", () => {
    const orphan: VersionChainEntry = { id: "o", parentId: "missing", overrides: { budgetUsd: 10 } };
    const note = versionOverrideNote({ analysis: orphan, chain: [orphan] });
    expect(note.changed).toEqual(["Budget $10"]);
    expect(note.inherited).toEqual([]);
  });

  it("labels an inherited setting without a version label rather than guessing one", () => {
    const note = versionOverrideNote({ analysis: V6, chain: CHAIN });
    expect(note.inherited).toEqual([
      { text: "Review capacity 6 h/week (declared)", fromVersionLabel: null },
    ]);
    expect(inheritedOverrideText(note.inherited[0])).toBe("Review capacity 6 h/week (declared)");
  });

  it("survives a cyclic chain without looping forever", () => {
    const x: VersionChainEntry = { id: "x", parentId: "y", overrides: { budgetUsd: 1 } };
    const y: VersionChainEntry = { id: "y", parentId: "x", overrides: { deadlineWeeks: 4 } };
    const note = versionOverrideNote({ analysis: x, chain: [x, y] });
    expect(note.inherited).toEqual([{ text: "Deadline 4 weeks", fromVersionLabel: null }]);
  });
});

/**
 * Evaluator P1: the edit panel labelled its own first option "(current)"
 * for scope and AI tooling, so a 70%-scope analysis offered "Full scope
 * (current)" preselected. The VALUE now comes from `inputsUsed`; this
 * resolves its SOURCE from the same lineage the banner reads, so the two
 * surfaces cannot tell different stories about where a value came from.
 */
describe("inputSources", () => {
  const root: VersionChainEntry = { id: "a", parentId: null, overrides: null };
  const scoped: VersionChainEntry = { id: "b", parentId: "a", overrides: { scopePct: 0.7 } };
  const later: VersionChainEntry = {
    id: "c",
    parentId: "b",
    overrides: { aiToolingAvailable: false },
  };
  const chain = [root, scoped, later];
  const labels = { a: "v1", b: "v2", c: "v3" };

  it("separates what this version changed from what it carried forward", () => {
    const sources = inputSources({ analysis: later, chain, versionLabels: labels });
    expect(sources.aiToolingAvailable).toEqual({ kind: "changed_here", fromVersionLabel: null });
    expect(sources.scopePct).toEqual({ kind: "inherited", fromVersionLabel: "v2" });
    expect(inputSourceText(sources.aiToolingAvailable)).toBe(
      "Used by this analysis — changed on this version",
    );
    expect(inputSourceText(sources.scopePct)).toBe(
      "Used by this analysis — carried forward from v2",
    );
  });

  it("credits the customer's own submission when no version overrode it", () => {
    const sources = inputSources({
      analysis: later,
      chain,
      versionLabels: labels,
      submitted: { budgetUsd: true, deadlineWeeks: false, riskTolerance: false },
    });
    expect(sources.budgetUsd.kind).toBe("entered_by_customer");
    expect(inputSourceText(sources.budgetUsd)).toBe(
      "Used by this analysis — entered by you when you submitted it",
    );
    // Nothing submitted and nothing overridden: say where it really came
    // from rather than implying the customer chose it.
    expect(sources.deadlineWeeks.kind).toBe("workspace_default");
    expect(sources.riskTolerance.kind).toBe("company_settings");
  });

  it("never claims a source it cannot see (ancestor outside the fetched window)", () => {
    const orphan: VersionChainEntry = { id: "o", parentId: "missing", overrides: null };
    const sources = inputSources({ analysis: orphan, chain: [orphan] });
    expect(sources.scopePct.kind).toBe("workspace_default");
    expect(sources.aiToolingAvailable.kind).toBe("company_settings");
  });

  it("survives a cyclic chain", () => {
    const x: VersionChainEntry = { id: "x", parentId: "y", overrides: { scopePct: 0.8 } };
    const y: VersionChainEntry = { id: "y", parentId: "x", overrides: { budgetUsd: 1 } };
    const sources = inputSources({ analysis: x, chain: [x, y] });
    expect(sources.scopePct.kind).toBe("changed_here");
    expect(sources.budgetUsd.kind).toBe("inherited");
  });
});

describe("compoundedLaborRateMultiplier", () => {
  it("multiplies every declaration in the chain — a nearest-declaration read understates it", () => {
    const a: VersionChainEntry = { id: "a", parentId: null, overrides: null };
    const b: VersionChainEntry = { id: "b", parentId: "a", overrides: { laborRateMultiplier: 0.9 } };
    const c: VersionChainEntry = { id: "c", parentId: "b", overrides: { laborRateMultiplier: 1.1 } };
    expect(
      compoundedLaborRateMultiplier({ analysis: c, chain: [a, b, c], versionLabels: { b: "v2" } }),
    ).toEqual({ factor: 0.99, fromVersionLabels: ["v2"] });
  });

  it("is 1 when nothing adjusted rates", () => {
    const a: VersionChainEntry = { id: "a", parentId: null, overrides: null };
    expect(compoundedLaborRateMultiplier({ analysis: a, chain: [a] }).factor).toBe(1);
  });
});

/**
 * The honest before/after. `describeOverrides` prints the stored override
 * RECORD; this prints a diff of what two versions actually ran on, so a
 * version that recorded a change it did not make shows nothing.
 */
describe("inputsUsedDelta", () => {
  const used = (over: Partial<InputsUsedSummary> = {}): InputsUsedSummary => ({
    budgetUsd: null,
    deadlineWeeks: null,
    riskTolerance: "medium",
    scopePct: 1,
    aiToolingAvailable: true,
    reviewCapacityHoursPerWeek: 3.2,
    ...over,
  });

  it("states each moved value as before → after", () => {
    expect(
      inputsUsedDelta(
        used({ scopePct: 0.7, aiToolingAvailable: false, budgetUsd: 10_000 }),
        used({ scopePct: 1, aiToolingAvailable: true, budgetUsd: 12_500 }),
      ),
    ).toEqual([
      "Budget: $10,000 → $12,500",
      "Scope target: 70% → 100%",
      "AI tooling: unavailable → available",
    ]);
  });

  it("prints NOTHING when a version claimed a change it did not make", () => {
    expect(inputsUsedDelta(used({ aiToolingAvailable: false }), used({ aiToolingAvailable: false }))).toEqual([]);
  });

  it("says 'none' rather than inventing a value for an unset target", () => {
    expect(inputsUsedDelta(used({ deadlineWeeks: 12 }), used({ deadlineWeeks: null }))).toEqual([
      "Deadline: 12 weeks → none",
    ]);
    expect(
      inputsUsedDelta(used({ reviewCapacityHoursPerWeek: null }), used({ reviewCapacityHoursPerWeek: 8 })),
    ).toEqual(["Review capacity: not declared → 8 h/week"]);
  });

  it("degrades to nothing on legacy rows that carry no inputsUsed", () => {
    expect(inputsUsedDelta(null, used())).toEqual([]);
    expect(inputsUsedDelta(used(), undefined)).toEqual([]);
  });
});
