/**
 * The one property that matters most here is that a PROJECT CAN ONLY
 * RESTRICT. A company decides its AI policy once; a project must be able to
 * narrow it and must never be able to widen it — not by a setting, not by a
 * mistake in the resolver. Most of this file is that property, tested from
 * both sides.
 */
import { describe, expect, it } from "vitest";

import { CompanyAiEnvironmentSchema, type CompanyAiEnvironment } from "@cba/contracts";

import { describeAiEnvironment, monthlyToolSpend, resolveAiPosture } from "./ai-environment";

function environment(overrides: Partial<CompanyAiEnvironment> = {}): CompanyAiEnvironment {
  return CompanyAiEnvironmentSchema.parse({
    approvedModels: [
      {
        id: "anthropic/claude-sonnet-5",
        provider: "anthropic",
        deployment: "external_api",
        mayReceiveSourceCode: true,
      },
      {
        id: "internal/llama-70b",
        provider: "internal",
        deployment: "self_hosted",
        mayReceiveSourceCode: true,
      },
    ],
    operatingLimits: { maxConcurrentAgents: 8, projectSpendLimitUsd: 5_000 },
    commercialTerms: { enterpriseDiscountPct: 0.2, pricingSource: "negotiated_contract" },
    ...overrides,
  });
}

describe("a workspace that has configured nothing behaves exactly as before", () => {
  it("resolves to the legacy two-state flag, with no ceilings and no rates", () => {
    const available = resolveAiPosture(undefined, undefined, true);
    expect(available.aiToolingAvailable).toBe(true);
    expect(available.maxConcurrentAgents).toBeNull();
    expect(available.spendLimitUsd).toBeNull();
    expect(available.costProfile).toBeNull();
    expect(available.notes).toEqual([]);

    expect(resolveAiPosture(undefined, undefined, false).aiToolingAvailable).toBe(false);
    // No opinion recorded preserves the historical default.
    expect(resolveAiPosture(undefined, undefined, undefined).aiToolingAvailable).toBe(true);
  });

  it("never invents a cost profile, because an empty one would claim customer rates", () => {
    // `resolveAiCostProfile` labels rates `customer_input` whenever a profile
    // object exists at all, so returning {} here would make the estimate
    // claim rates nobody entered.
    const bare = resolveAiPosture(
      CompanyAiEnvironmentSchema.parse({}),
      { posture: "use_approved_tools" },
      true,
    );
    expect(bare.costProfile).toBeNull();
  });
});

describe("the project's three-way choice", () => {
  it("no_ai turns AI off and says so in the customer's own words", () => {
    const resolved = resolveAiPosture(
      environment(),
      { posture: "no_ai", reason: "Client contract forbids third-party AI on this engagement." },
      true,
    );
    expect(resolved.aiToolingAvailable).toBe(false);
    expect(resolved.allowedModelIds).toEqual([]);
    expect(resolved.notes).toContain(
      "Client contract forbids third-party AI on this engagement.",
    );
  });

  it("use_approved_tools takes everything the company approved", () => {
    const resolved = resolveAiPosture(environment(), { posture: "use_approved_tools" }, true);
    expect(resolved.aiToolingAvailable).toBe(true);
    expect(resolved.allowedModelIds).toEqual([
      "anthropic/claude-sonnet-5",
      "internal/llama-70b",
    ]);
    expect(resolved.maxConcurrentAgents).toBe(8);
    expect(resolved.spendLimitUsd).toBe(5_000);
    expect(resolved.costProfile?.discountPct).toBe(0.2);
  });

  it("restricted_for_this_project narrows the model list by intersection", () => {
    const resolved = resolveAiPosture(
      environment(),
      {
        posture: "restricted_for_this_project",
        allowedModelIds: ["internal/llama-70b"],
        reason: "Regulated workload — internal inference only.",
      },
      true,
    );
    expect(resolved.allowedModelIds).toEqual(["internal/llama-70b"]);
    expect(resolved.notes).toContain("Regulated workload — internal inference only.");
  });
});

describe("a project can only restrict — never widen", () => {
  it("cannot name a model the company has not approved", () => {
    const resolved = resolveAiPosture(
      environment(),
      {
        posture: "restricted_for_this_project",
        allowedModelIds: ["someone-elses/unapproved-model", "internal/llama-70b"],
      },
      true,
    );
    // Intersection, not replacement.
    expect(resolved.allowedModelIds).toEqual(["internal/llama-70b"]);
  });

  it("cannot raise the concurrency ceiling or the spend limit", () => {
    const resolved = resolveAiPosture(
      environment(),
      {
        posture: "restricted_for_this_project",
        maxConcurrentAgents: 40,
        spendLimitUsd: 1_000_000,
      },
      true,
    );
    expect(resolved.maxConcurrentAgents).toBe(8);
    expect(resolved.spendLimitUsd).toBe(5_000);
  });

  it("CAN lower both", () => {
    const resolved = resolveAiPosture(
      environment(),
      { posture: "restricted_for_this_project", maxConcurrentAgents: 2, spendLimitUsd: 500 },
      true,
    );
    expect(resolved.maxConcurrentAgents).toBe(2);
    expect(resolved.spendLimitUsd).toBe(500);
  });

  it("cannot loosen source-code handling — the type does not allow it, and nor does the resolver", () => {
    const confined = environment({
      handling: { sourceCodeMayLeaveBoundary: false, restrictedDataClasses: [], humanReviewRequired: true, aiMayDeployToProduction: false, notes: [] },
    });
    const resolved = resolveAiPosture(confined, { posture: "use_approved_tools" }, true);
    expect(resolved.sourceCodeConfinedToBoundary).toBe(true);
    // The external model is not eligible; the self-hosted one is.
    expect(resolved.allowedModelIds).toEqual(["internal/llama-70b"]);
    expect(resolved.notes.join(" ")).toContain("run outside your network");
  });

  it("cannot turn AI back on when the legacy flag says it is off", () => {
    // Both controls exist during the transition, and the stricter wins.
    const resolved = resolveAiPosture(environment(), { posture: "use_approved_tools" }, false);
    expect(resolved.aiToolingAvailable).toBe(false);
  });
});

describe("restrictions that leave nothing usable", () => {
  it("turn AI off rather than silently running on an unapproved model", () => {
    const confined = environment({
      approvedModels: [
        {
          id: "anthropic/claude-sonnet-5",
          provider: "anthropic",
          deployment: "external_api",
          mayReceiveSourceCode: true,
          mayReceiveSensitiveData: false,
        },
      ],
      handling: { sourceCodeMayLeaveBoundary: false, restrictedDataClasses: [], humanReviewRequired: true, aiMayDeployToProduction: false, notes: [] },
    });
    const resolved = resolveAiPosture(confined, { posture: "use_approved_tools" }, true);
    expect(resolved.aiToolingAvailable).toBe(false);
    expect(resolved.allowedModelIds).toEqual([]);
    expect(resolved.notes.join(" ")).toContain("all-human");
  });
});

describe("what the tooling costs to have at all", () => {
  it("sums seats, platform fees and reserved capacity", () => {
    const withTools = environment({
      approvedTools: [
        { id: "copilot", label: "Coding assistant", kind: "external", seatMonthlyUsd: 39, seats: 20 },
        { id: "platform", label: "Agent platform", kind: "external", platformMonthlyUsd: 2_000 },
      ],
      commercialTerms: { reservedCapacityMonthlyUsd: 1_500 },
    });
    expect(monthlyToolSpend(withTools)).toBe(39 * 20 + 2_000 + 1_500);
    // …and it reaches the engine as a subscription to ALLOCATE a share of,
    // never as a charge added whole to every plan.
    const resolved = resolveAiPosture(withTools, { posture: "use_approved_tools" }, true);
    expect(resolved.costProfile?.subscriptionMonthlyUsd).toBe(4_280);
  });

  it("prefers a model's own negotiated rates over the account-level terms", () => {
    const withModelRates = environment({
      approvedModels: [
        {
          id: "anthropic/claude-sonnet-5",
          provider: "anthropic",
          deployment: "external_api",
          mayReceiveSourceCode: true,
          mayReceiveSensitiveData: false,
          costProfile: { rates: { inputPer1M: 1.8, outputPer1M: 9 } },
        },
      ],
    });
    const resolved = resolveAiPosture(withModelRates, { posture: "use_approved_tools" }, true);
    expect(resolved.costProfile?.rates?.inputPer1M).toBe(1.8);
  });
});

describe("what the customer is told about their environment", () => {
  it("is honest when nothing is configured", () => {
    expect(describeAiEnvironment(undefined)).toContain("No approved AI models are recorded");
    expect(describeAiEnvironment(undefined)).toContain("published rates");
  });

  it("describes it in plain language with no internal vocabulary", () => {
    const described = describeAiEnvironment(
      environment({
        handling: { sourceCodeMayLeaveBoundary: false, restrictedDataClasses: [], humanReviewRequired: true, aiMayDeployToProduction: false, notes: [] },
      }),
    );
    expect(described).toContain("2 approved models across 2 providers");
    expect(described).toContain("1 of them running inside your own network");
    expect(described).toContain("at most 8 agents at once");
    expect(described).toContain("source code stays inside your network");
    for (const banned of ["packet", "envelope", "burn", "top-down", "benchmark constant"]) {
      expect(described.toLowerCase()).not.toContain(banned);
    }
  });
});
