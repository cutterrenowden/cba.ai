import { describe, expect, it } from "vitest";

import { recomputeVersionLabels } from "./version-labels";

describe("recomputeVersionLabels (BL-04 AC3 residual / C2-03 / qa-c2-N1)", () => {
  it("labels recomputes v2, v3, … per root family in creation order", () => {
    const labels = recomputeVersionLabels([
      { id: "base", parentId: null, createdAt: "2026-07-29T04:00:00.000Z" },
      { id: "late", parentId: "base", createdAt: "2026-07-29T04:41:00.000Z" },
      { id: "early", parentId: "base", createdAt: "2026-07-29T04:37:00.000Z" },
    ]);

    expect(labels).toEqual({ early: "v2", late: "v3" });
  });

  it("distinguishes two recomputes with identical overrides (the C2-03 edge)", () => {
    // Overrides are irrelevant to the ordinal — same-override siblings
    // still get distinct labels.
    const labels = recomputeVersionLabels([
      { id: "p", parentId: null, createdAt: "2026-07-29T04:00:00.000Z" },
      { id: "a", parentId: "p", createdAt: "2026-07-29T04:37:00.000Z" },
      { id: "b", parentId: "p", createdAt: "2026-07-29T04:41:00.000Z" },
    ]);

    expect(labels.a).not.toBe(labels.b);
  });

  it("numbers a recompute of a recompute within the root lineage (qa-c2-N1)", () => {
    // Cycle-2 QA's exact shape: child of the baseline at 4:37, recompute
    // OF THAT RECOMPUTE at 4:41 — previously both rendered "v2".
    const labels = recomputeVersionLabels([
      { id: "base", parentId: null, createdAt: "2026-07-29T04:00:00.000Z" },
      { id: "child", parentId: "base", createdAt: "2026-07-29T04:37:00.000Z" },
      { id: "grandchild", parentId: "child", createdAt: "2026-07-29T04:41:00.000Z" },
    ]);

    expect(labels).toEqual({ child: "v2", grandchild: "v3" });
  });

  it("keeps separate roots in separate families and skips baselines", () => {
    const labels = recomputeVersionLabels([
      { id: "base1", parentId: null, createdAt: "2026-07-29T04:00:00.000Z" },
      { id: "base2", createdAt: "2026-07-29T04:01:00.000Z" },
      { id: "r1", parentId: "base1", createdAt: "2026-07-29T04:10:00.000Z" },
      { id: "r2", parentId: "base2", createdAt: "2026-07-29T04:20:00.000Z" },
    ]);

    expect(labels).toEqual({ r1: "v2", r2: "v2" });
  });

  it("breaks created-at ties deterministically by id", () => {
    const at = "2026-07-29T04:37:00.000Z";
    const labels = recomputeVersionLabels([
      { id: "p", parentId: null, createdAt: "2026-07-29T04:00:00.000Z" },
      { id: "b", parentId: "p", createdAt: at },
      { id: "a", parentId: "p", createdAt: at },
    ]);

    expect(labels).toEqual({ a: "v2", b: "v3" });
  });

  it("assigns no label when an ancestor is outside the fetched window", () => {
    // The chain cannot be resolved to its baseline, so an ordinal could
    // collide with unfetched siblings — callers fall back to the plain
    // "Recomputed" marker instead.
    const labels = recomputeVersionLabels([
      { id: "orphan", parentId: "not-fetched", createdAt: "2026-07-29T04:10:00.000Z" },
    ]);

    expect(labels).toEqual({});
  });

  it("survives a parent cycle without looping", () => {
    const labels = recomputeVersionLabels([
      { id: "x", parentId: "y", createdAt: "2026-07-29T04:00:00.000Z" },
      { id: "y", parentId: "x", createdAt: "2026-07-29T04:01:00.000Z" },
    ]);

    expect(labels).toEqual({});
  });
});
