import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

import { ExecutionApproaches } from "./ExecutionApproaches";

const candidate = (id: string, cost: number, weeks: number, scopePct = 1, delivered?: number) => ({
  id,
  templateId: id.split("@")[0],
  label: id,
  scopePct,
  deliveredEffortShare: delivered ?? scopePct,
  cost: { total: { optimistic: cost * 0.8, expected: cost, pessimistic: cost * 1.3 } },
  durationWeeks: { optimistic: weeks * 0.8, expected: weeks, pessimistic: weeks * 1.3 },
});

const set = (recommendedPlanId: string, candidates: unknown[]) =>
  ({ recommendedPlanId, candidates }) as never;

describe("ExecutionApproaches", () => {
  it("renders the three families with the recommendation badged", () => {
    const html = renderToStaticMarkup(
      <ExecutionApproaches
        scenarioSet={set("balanced_hybrid@1", [
          candidate("engineer_only@1", 112386, 34.8),
          candidate("balanced_hybrid@1", 74529, 18.52),
          candidate("ai_heavy@1", 49406, 13.89),
        ])}
      />,
    );
    expect(html).toContain("Human-only");
    expect(html).toContain("Hybrid");
    expect(html).toContain("AI-heavy");
    expect(html.match(/Recommended/g)).toHaveLength(1);
    expect(html).toContain("$112,386");
  });

  it("shows the recommended reduced-scope variant inside its family column", () => {
    const html = renderToStaticMarkup(
      <ExecutionApproaches
        scenarioSet={set("ai_heavy@0.7", [
          candidate("engineer_only@1", 112386, 34.8),
          candidate("balanced_hybrid@1", 74529, 18.52),
          candidate("ai_heavy@1", 49406, 13.89),
          candidate("ai_heavy@0.7", 38978, 11.35, 0.7, 0.71),
        ])}
      />,
    );
    expect(html).toContain("$38,978");
    expect(html).not.toContain("$49,406");
    expect(html).toContain("delivers ~71%");
  });

  it("renders nothing when fewer than two families exist", () => {
    const html = renderToStaticMarkup(
      <ExecutionApproaches scenarioSet={set("engineer_only@1", [candidate("engineer_only@1", 1, 1)])} />,
    );
    expect(html).toBe("");
  });
});
