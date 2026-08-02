import { describe, expect, it } from "vitest";

import {
  inheritedOverrideText,
  versionOverrideNote,
  type VersionChainEntry,
} from "./version-note";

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
