// @vitest-environment jsdom
/**
 * MECHANICAL VOCABULARY GATE FOR THE ANALYSIS RESULT PAGE.
 *
 * One of these has existed for the dashboard and the capacity board since
 * pass 4; the result page — the surface a customer spends the most time on,
 * and the one carrying the AI forecast — had none, so every internal word it
 * shipped was caught by review or not at all (baseline §5 H10).
 *
 * Two assertions per term, deliberately:
 *
 *  - against the rendered DOM TEXT, which is what a reader sees;
 *  - against the raw HTML, so a `title=`, an `aria-label=` or an `alt=` can
 *    never park a banned term where the text assertion cannot reach it.
 *
 * The engine's own sentences are inside the fixtures on purpose. Several of
 * them arrive carrying our vocabulary — "measured company burn", "Bottom-up
 * 530M tokens vs …", "active agent-hours" — and the client rewrites them on
 * the way to the screen (`plainEngineWording`). Testing against the engine's
 * real phrasing is what makes that rewrite load-bearing instead of decorative.
 *
 * NOT COVERED, and honestly: `RecomputeForm` renders the label "Effort
 * multiplier" inside the collapsed advanced panel. It is owned elsewhere and
 * is not rendered here; the term stays on the banned list so that whoever
 * fixes that component can add it to this test's render set and see it pass.
 */
import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import {
  AnalysisResponseSchema,
  loadFixture,
  type AnalysisResponse,
  type PublicAiUsageEstimate,
  type PublicExecutionPlan,
} from "@cba/contracts";

import { AiOperatingPlan } from "./AiOperatingPlan";
import { OtherOptionsConsidered } from "./OtherOptionsConsidered";
import { OutcomeSummary, OwnersAndAiResponsibilities, PlanDecision } from "./OutcomeSummary";
import { PhaseTimeline } from "./PhaseTimeline";
import { ScenarioCandidateCard } from "./ScenarioCandidateCard";
import { WhatCouldChangeThis } from "./WhatCouldChangeThis";
import { WhatRemainsUncertain } from "./WhatRemainsUncertain";

const t = (optimistic: number, expected: number, pessimistic: number) => ({
  optimistic,
  expected,
  pessimistic,
});

function analysis(): AnalysisResponse {
  const fixture = loadFixture<{ schemaVersion: string; data: unknown }>("analysis-success");
  return AnalysisResponseSchema.parse(fixture.data);
}

/**
 * Derived phases as the current engine emits them. The stored fixture
 * predates `phases`, and a plan without them renders no timeline at all —
 * which would quietly excuse the timeline from this gate.
 */
function phases(plan: PublicExecutionPlan) {
  const ids = plan.packets.map((packet) => packet.id);
  return [
    {
      index: 0,
      name: "Foundation",
      startWeek: 0,
      finishWeek: 2.4,
      packetIds: ids.slice(0, 1),
      dependsOnPhaseIndexes: [] as number[],
      humanRoles: ["Senior engineers"],
      aiAssisted: false,
      cost: t(2000, 4000, 7000),
      parallelWithPrevious: false,
      risks: ["On the critical path — delays here move the end date"],
    },
    {
      index: 1,
      name: "Build — backend",
      startWeek: 2.4,
      finishWeek: 6.87,
      packetIds: ids.slice(1),
      dependsOnPhaseIndexes: [0],
      humanRoles: ["Senior engineers", "Staff engineer (review rotation)"],
      aiAssisted: true,
      aiNote: "AI-assisted: implementation and tests for 2 items (human review required)",
      reviewNote: "Review by Staff engineer (review rotation)",
      cost: t(3732.9, 5952.87, 10592.31),
      parallelWithPrevious: false,
      risks: ["On the critical path — delays here move the end date"],
    },
  ];
}

function recommended(): PublicExecutionPlan {
  const set = analysis().scenarioSet;
  const plan = set.candidates.find((p) => p.id === set.recommendedPlanId) ?? set.candidates[0];
  return { ...plan, phases: phases(plan) };
}

/**
 * An AI estimate carrying the ENGINE's real sentences, including every one
 * that ships our vocabulary. Verbatim from `packages/core/src/plan` so the
 * rewrite is tested against what actually arrives, not against a sanitized
 * paraphrase of it.
 */
function aiUsage(overrides: Partial<PublicAiUsageEstimate> = {}): PublicAiUsageEstimate {
  return {
    workload: {
      agents: 4,
      activeHoursPerDay: 8,
      workingDays: 43,
      agentHours: 428,
      loops: 3424,
      tokensByType: {
        uncachedInput: t(11_000_000, 19_000_000, 34_000_000),
        cachedRead: t(98_000_000, 171_000_000, 313_000_000),
        cacheWrite: t(12_000_000, 21_000_000, 38_000_000),
        tool: t(20_000_000, 34_000_000, 62_000_000),
        output: t(9_000_000, 15_000_000, 28_000_000),
      },
      totalTokens: t(163_000_000, 284_000_000, 519_000_000),
    },
    cost: {
      byType: {},
      providerTotal: t(200, 370, 770),
      internalComputeUsd: t(0, 0, 0),
      subscriptionAllocationUsd: t(0, 0, 0),
      attributedTotal: t(200, 370, 770),
      incrementalTotal: t(200, 370, 770),
    },
    modelMix: [{ modelId: "anthropic/claude-sonnet-5", share: 1 }],
    assumptions: [
      {
        text: "428 active agent-hours from 214 human-equivalent effort-hours of AI-assigned work at 2 agent-hours each.",
        source: "benchmark",
      },
      {
        text: "Per-loop token sizes calibrated to measured company burn of 700k tokens per active agent-hour.",
        source: "company_history",
      },
      {
        text: "Burn rate revised ×1.20 by estimate validation to stay within plausible sustained-agent bounds.",
        source: "derived",
      },
    ],
    inferredDrivers: [
      {
        key: "cachedContextPerLoop",
        label: "Codebase context re-read per loop",
        unit: "tokens",
        range: t(30_000, 50_000, 80_000),
        origin: "generic_benchmark",
        source: "engine benchmark (DEFAULT_AI_USAGE_BENCHMARKS)",
        reason:
          "No repository is connected, so this is the engine's flat benchmark. It is the largest single term in this forecast.",
        companySpecific: false,
        swingFactor: "the size of the codebase agents work in",
      },
      {
        key: "retryRate",
        label: "Retries and failed attempts",
        unit: "multiplier on non-cached tokens",
        range: t(1.15, 1.3, 1.55),
        origin: "generic_benchmark",
        source: "engine benchmark (DEFAULT_AI_USAGE_BENCHMARKS)",
        reason: "Failed attempts and discarded work add to the tokens not served from cache.",
        companySpecific: false,
        swingFactor: "first-pass success rate",
      },
      {
        key: "reasoningTokensPerLoop",
        label: "Reasoning tokens billed separately",
        unit: "tokens",
        range: t(0, 0, 0),
        origin: "unresolved",
        source: "no model in the pricing snapshot bills reasoning separately",
        reason: "",
        companySpecific: false,
        swingFactor: "adopting a model that prices reasoning separately",
        unresolvedReason:
          "Every model in this project's pricing snapshot bills reasoning inside its output tokens. A model that billed it separately would need its own rate.",
      },
      {
        key: "modelMix",
        label: "Model and provider mix",
        unit: "share",
        range: t(1, 1, 1),
        origin: "workspace_configuration",
        source: "the AI resource profile on this plan",
        reason: "All AI work in this plan runs on one model.",
        companySpecific: true,
        swingFactor: "adopting a second model",
      },
    ],
    repository: {
      scale: "unknown",
      linesOfCode: null,
      sizedTheContext: false,
      basis: "No repository was connected when this analysis ran.",
    },
    validation: {
      status: "passed",
      revisions: 0,
      unresolved: [],
      scaleChecks: [
        {
          method: "bottom_up_vs_top_down",
          status: "passed",
          independentOfEffortEstimate: false,
          detail:
            "Bottom-up 284M tokens vs 300M (agent-hours × sustained burn), within 3×. Both sides multiply the SAME agent-hours.",
        },
        {
          method: "repository_scale",
          status: "unavailable",
          independentOfEffortEstimate: true,
          detail: "No repository signal is available in this workspace.",
        },
      ],
      topDown: {
        routes: [
          {
            method: "backlog_operating_hours",
            status: "passed",
            independentOfEffortEstimate: true,
            impliedTokens: t(120_000_000, 340_000_000, 900_000_000),
            ratio: 0.84,
            detail: "86 agent-hours per work item, inside the 3–500 range for medium work.",
          },
        ],
        independentBand: t(120_000_000, 340_000_000, 900_000_000),
        independentRouteCount: 1,
        agrees: true,
      },
    },
    ...overrides,
  };
}

/**
 * The whole customer-visible result page, in the order the page renders it.
 * Administrative panels (review, export, outcomes, delete) and the advanced
 * recompute form are owned elsewhere and excluded — see the header note.
 */
function renderResultPage(usage: PublicAiUsageEstimate | undefined = aiUsage()) {
  const base = analysis();
  const plan: PublicExecutionPlan = { ...recommended(), aiUsage: usage };
  return render(
    <>
      <OutcomeSummary
        analysis={base}
        plan={plan}
        capacityReviewHoursPerWeek={3.2}
        itemTitles={base.itemTitles ?? {}}
      />
      <PhaseTimeline
        plan={plan}
        itemTitles={base.itemTitles ?? {}}
        intro={<OwnersAndAiResponsibilities plan={plan} />}
      />
      <AiOperatingPlan plan={plan} />
      <PlanDecision
        analysis={base}
        plan={plan}
        capacityReviewHoursPerWeek={3.2}
        itemTitles={base.itemTitles ?? {}}
      />
      {base.scenarioSet.candidates.map((candidate) => (
        <ScenarioCandidateCard
          key={candidate.id}
          plan={candidate}
          named={base.scenarioSet.named}
          recommended={candidate.id === base.scenarioSet.recommendedPlanId}
          deadlineWeeks={base.constraints?.deadlineWeeks ?? null}
          itemTitles={base.itemTitles ?? {}}
        />
      ))}
      <WhatCouldChangeThis sensitivity={base.sensitivity} />
      <OtherOptionsConsidered
        rejected={base.scenarioSet.rejected}
        itemTitles={base.itemTitles ?? {}}
        analysisId={base.id}
      />
      <WhatRemainsUncertain analysis={base} recommendedPlan={plan} />
    </>,
  );
}

/**
 * Every term the pass-8 wording review banned from customer-visible
 * surfaces, plus the snake_case forms of the two that also exist as engine
 * identifiers — a raw `uncertainty_spread` in a table is the same leak as the
 * phrase, and would otherwise slip past a space-separated match.
 */
const BANNED_VOCABULARY = [
  "evidence standing",
  "packet",
  "plan shape",
  "composition template",
  "binder",
  "validation ledger",
  "ratio check",
  "scale check",
  "inference factor",
  "execution envelope",
  "effort multiplier",
  "uncertainty spread",
  "uncertainty_spread",
  "recompute lineage",
  "burn",
  "top-down",
  "top down",
  "bottom-up",
  "bottom up",
  "agent-hour",
];

function expectNoBannedVocabulary(): void {
  const text = (document.body.textContent ?? "").toLowerCase();
  const html = (document.body.innerHTML ?? "").toLowerCase();
  for (const term of BANNED_VOCABULARY) {
    expect(text, `internal vocabulary "${term}" is visible on the result page`).not.toContain(
      term,
    );
    expect(
      html,
      `internal vocabulary "${term}" is hidden in an attribute on the result page`,
    ).not.toContain(term);
  }
}

afterEach(() => {
  document.body.innerHTML = "";
});

describe("result page vocabulary", () => {
  it("ships none of the banned terms, in text or in an attribute", () => {
    renderResultPage();
    expectNoBannedVocabulary();
  });

  it("still ships none of them on a plan with no AI estimate at all", () => {
    renderResultPage(undefined);
    expectNoBannedVocabulary();
  });

  it("rewrites the engine's own vocabulary rather than dropping the sentence", () => {
    renderResultPage();
    // The engine's calibration assumption survives, in customer words, with
    // its number untouched.
    expect(
      screen.getByText(/calibrated to measured company consumption of 700k tokens/),
    ).toBeInTheDocument();
    expect(screen.getByText(/Consumption rate revised ×1.20/)).toBeInTheDocument();
    expect(screen.getByText(/Work-based 284M tokens vs 300M/)).toBeInTheDocument();
    expect(
      screen.getByText(/428 agent operating hours from 214 human-equivalent effort-hours/),
    ).toBeInTheDocument();
  });

  it("prints no numeric confidence score and no method id anywhere", () => {
    renderResultPage();
    const html = document.body.innerHTML.toLowerCase();
    for (const methodId of [
      "bottom_up_vs_top_down",
      "repository_scale",
      "backlog_operating_hours",
      "company_history_burn",
      "tokens_per_work_item",
    ]) {
      expect(html, `raw method id "${methodId}" rendered`).not.toContain(methodId);
    }
    // "Confidence" as a customer-facing score is gone; the tightness index is
    // labelled as an index inside the per-plan technical disclosure only.
    expect(screen.queryByText(/plan confidence/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/confidence score/i)).not.toBeInTheDocument();
  });
});

describe("result page information order", () => {
  it("reads recommendation → timeline → AI usage → cost and next action", () => {
    renderResultPage();
    const headings = [...document.querySelectorAll("h2")].map((h) =>
      (h.textContent ?? "").trim(),
    );
    expect(headings).toEqual([
      expect.stringMatching(/^Recommended approach:/),
      "Phase-by-phase timeline",
      "AI usage and cost",
      "Cost, completion, and next action",
    ]);
  });

  it("puts what happens first above the timeline, and the total below the AI figure", () => {
    renderResultPage();
    const nodes = [...document.body.querySelectorAll("*")];
    /**
     * Document position of the DEEPEST element matching — every ancestor of a
     * match also matches, and the innermost one is the sentence itself.
     */
    const order = (text: RegExp) => {
      const matches = nodes.filter((node) => text.test((node.textContent ?? "").trim()));
      expect(matches.length, `no element matched ${text}`).toBeGreaterThan(0);
      return nodes.indexOf(matches[matches.length - 1]);
    };
    expect(order(/^Start with:/)).toBeLessThan(order(/^Owners:/));
    expect(order(/^Owners:/)).toBeLessThan(order(/Expected AI consumption:/));
    expect(order(/Expected AI consumption:/)).toBeLessThan(order(/^Total cost:/));
    expect(order(/^Total cost:/)).toBeLessThan(order(/^Next action:/));
  });
});
