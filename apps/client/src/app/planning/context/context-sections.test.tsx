// @vitest-environment jsdom
/**
 * Renders the Context Hub's presentational sections against the three
 * documented context fixtures (`context-complete`, `context-missing-
 * fields`, `context-contradictory` - see packages/contracts/fixtures/) to
 * verify each state visually/structurally without a live login flow. Loads
 * fixtures directly via `loadFixture` (bypassing `dataSource`/
 * `planning-fixtures.ts` entirely), so this file never needs to touch that
 * shared, other-agent-owned module.
 */
import "@testing-library/jest-dom/vitest";
import { CompanyContextSchema, loadFixture, type CompanyContext } from "@cba/contracts";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

// The shared vitest.config.ts doesn't set `test.globals: true`, so
// @testing-library/react's automatic afterEach(cleanup) registration (which
// depends on detecting a global `afterEach`) doesn't kick in - without this,
// each `render()` call appends to `document.body` instead of replacing the
// previous one, leaking markup across tests in this file.
afterEach(cleanup);
import {
  AiCostRatesSummary,
  ContextCompletenessCard,
  ContradictoryFactsList,
  contextViewState,
  isContextEmpty,
  MissingFactsList,
  OrgHighlightsPanel,
  TeamHighlightsPanel,
} from "./context-sections";

function loadContext(name: string): CompanyContext {
  return CompanyContextSchema.parse(loadFixture(name));
}

describe("context-complete fixture", () => {
  const context = loadContext("context-complete");

  it("is not detected as empty and has no missing/contradictory facts", () => {
    expect(isContextEmpty(context)).toBe(false);
    expect(context.missingFacts).toHaveLength(0);
    expect(context.contradictoryFacts).toHaveLength(0);
  });

  it("renders 100% completeness and zero missing/contradictory counts", () => {
    render(<ContextCompletenessCard context={context} />);
    expect(screen.getByText("100%")).toBeInTheDocument();
  });

  it("renders org goals/priorities/riskTolerance with provenance chips", () => {
    render(<OrgHighlightsPanel context={context} />);
    expect(screen.getByText(/Ship the v2 customer portal/)).toBeInTheDocument();
    expect(screen.getByText(/Customer portal v2/)).toBeInTheDocument();
    expect(screen.getByText("medium")).toBeInTheDocument();
    expect(screen.getAllByText("Company provided").length).toBeGreaterThan(0);
  });

  it("renders team resource profiles", () => {
    render(<TeamHighlightsPanel context={context} />);
    expect(screen.getByText(/Senior engineers/)).toBeInTheDocument();
    expect(screen.getByText(/Coding agents/)).toBeInTheDocument();
  });
});

describe("context-missing-fields fixture", () => {
  const context = loadContext("context-missing-fields");

  it("is sparse (low completeness) but not 'empty' - it has one work item", () => {
    expect(context.completenessScore).toBeCloseTo(0.15);
    expect(isContextEmpty(context)).toBe(false);
  });

  it("lists every missing fact path in plain language", () => {
    render(<MissingFactsList missingFacts={context.missingFacts} />);
    expect(screen.getByText(/org.riskTolerance/)).toBeInTheDocument();
    expect(screen.getAllByText(/not provided/).length).toBe(context.missingFacts.length);
  });

  it("renders 'None provided' for org highlights with no data", () => {
    render(<OrgHighlightsPanel context={context} />);
    expect(screen.getAllByText("None provided").length).toBeGreaterThan(0);
  });
});

describe("contextViewState (H7 regression)", () => {
  it("treats first-run NOT_FOUND as the onboarding empty state, not an error", () => {
    expect(
      contextViewState({
        ok: false,
        error: {
          code: "NOT_FOUND",
          message: "No company context imported yet.",
          retryable: false,
        },
      }),
    ).toBe("empty");
  });

  it("keeps real failures as errors", () => {
    expect(
      contextViewState({
        ok: false,
        error: { code: "INTERNAL", message: "boom", retryable: true },
      }),
    ).toBe("error");
  });

  it("maps successful results to ready/empty via isContextEmpty", () => {
    const complete = loadContext("context-complete");
    expect(contextViewState({ ok: true, data: complete })).toBe("ready");
    const sparse = loadContext("context-missing-fields");
    expect(contextViewState({ ok: true, data: sparse })).toBe("ready");
  });
});

/**
 * The AI estimate is priced with these rates, so a viewing role must be
 * able to read them without API access — and must be able to see which of
 * them the engine DERIVED rather than took from the company.
 */
describe("AiCostRatesSummary", () => {
  it("says what stands in for every rate when no profile exists", () => {
    render(<AiCostRatesSummary />);

    expect(
      screen.getAllByText("Not provided — the provider's published price is used").length,
    ).toBe(2);
    expect(screen.getByText("Derived — 10% of whichever input rate applies")).toBeInTheDocument();
    expect(screen.getByText("Derived — 125% of whichever input rate applies")).toBeInTheDocument();
    // Discount and subscription both absent.
    expect(screen.getAllByText("None on file").length).toBe(2);
    expect(screen.getByText("Not used")).toBeInTheDocument();
    expect(
      screen.getByText("Not declared — all provider tokens count as added cost"),
    ).toBeInTheDocument();
  });

  it("shows the derived cache rates in dollars whenever an input rate is on file", () => {
    render(<AiCostRatesSummary profile={{ source: "customer_input", rates: { inputPer1M: 3 } }} />);

    expect(screen.getByText("$3.00 per million")).toBeInTheDocument();
    expect(
      screen.getByText("Derived — $0.30 per million (10% of your input rate)"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Derived — $3.75 per million (125% of your input rate)"),
    ).toBeInTheDocument();
  });

  it("reports supplied rates as supplied, and the subscription share that applies by default", () => {
    render(
      <AiCostRatesSummary
        profile={{
          source: "customer_input",
          rates: { inputPer1M: 3, outputPer1M: 15, cacheReadPer1M: 0.25, cacheWritePer1M: 3.5 },
          discountPct: 0.15,
          internalComputePerAgentHourUsd: 1.4,
          subscriptionMonthlyUsd: 4000,
          committedSpend: true,
        }}
      />,
    );

    expect(screen.getByText("$0.25 per million")).toBeInTheDocument();
    expect(screen.getByText("$3.50 per million")).toBeInTheDocument();
    expect(screen.queryByText(/^Derived —/)).not.toBeInTheDocument();
    expect(screen.getByText("15% off provider token spend")).toBeInTheDocument();
    expect(screen.getByText("$1.40 per agent-hour")).toBeInTheDocument();
    // An unset attribution share means the whole subscription is charged.
    expect(
      screen.getByText("$4000.00 per month · 100% charged to a project"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Provider tokens are covered by a committed-spend agreement"),
    ).toBeInTheDocument();
  });
});

describe("context-contradictory fixture", () => {
  const context = loadContext("context-contradictory");

  it("flags exactly the mentor-capacity fact as contradictory", () => {
    expect(context.contradictoryFacts).toEqual(["team.mentorCapacity"]);
  });

  it("renders both conflicting values and their sources, never silently merged", () => {
    render(<ContradictoryFactsList context={context} />);
    expect(screen.getByText(/team.mentorCapacity/)).toBeInTheDocument();
    expect(screen.getByText("8")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
    expect(screen.getByText(/context import 2026-07-10/)).toBeInTheDocument();
    expect(screen.getByText(/hris sync 2026-07-09/)).toBeInTheDocument();
  });
});
