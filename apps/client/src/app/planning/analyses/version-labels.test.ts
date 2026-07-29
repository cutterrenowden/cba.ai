import { describe, expect, it } from "vitest";

import { recomputeVersionLabels } from "./version-labels";

describe("recomputeVersionLabels (BL-04 AC3 residual / C2-03)", () => {
  it("labels recomputes v2, v3, … per parent family in creation order", () => {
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
      { id: "a", parentId: "p", createdAt: "2026-07-29T04:37:00.000Z" },
      { id: "b", parentId: "p", createdAt: "2026-07-29T04:41:00.000Z" },
    ]);

    expect(labels.a).not.toBe(labels.b);
  });

  it("keeps separate parents in separate families and skips baselines", () => {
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
      { id: "b", parentId: "p", createdAt: at },
      { id: "a", parentId: "p", createdAt: at },
    ]);

    expect(labels).toEqual({ a: "v2", b: "v3" });
  });
});
