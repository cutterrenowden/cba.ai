/**
 * Resolving a company AI environment and a project's posture into the inputs
 * the engine already consumes.
 *
 * The engine deliberately does not learn about tools, providers or policies.
 * It learns about availability, a concurrency cap, a cost profile, and which
 * work must stay with people — the four things it already had, now derived
 * from something a company can actually describe instead of from a boolean and
 * a hand-written JSON blob.
 *
 * TWO RULES THAT MAKE THIS SAFE TO ADOPT INCREMENTALLY
 *
 * 1. A PROJECT MAY ONLY RESTRICT. Every project-level field narrows the
 *    company's setting and none widens it, so a project cannot loosen a
 *    company policy by accident or by a mistake in this file. Concurrency
 *    takes the minimum, spend limits take the minimum, source-code handling
 *    can only be tightened, and the allowed-model list is intersected with the
 *    approved list rather than replacing it.
 *
 * 2. ABSENT MEANS UNCHANGED. A workspace with no environment resolves to
 *    exactly what it does today: availability from the two-state flag,
 *    concurrency from the engine benchmark, rates from the pricing snapshot.
 *    Nothing here can move a number for a workspace that has not configured
 *    it, which is what lets it ship before any customer has filled it in.
 */
import type {
  AiCostProfile,
  CompanyAiEnvironment,
  ProjectAiPosture,
  ProjectAiRestriction,
} from "@cba/contracts";

/** What the engine needs, and nothing else. */
export interface ResolvedAiPosture {
  /**
   * Maps onto `PolicyContext.aiToolingAvailable`. False for `no_ai`, and
   * false when a restriction leaves no usable model — a project restricted
   * to models the company has not approved has no AI, whatever it intended.
   */
  aiToolingAvailable: boolean;
  /** Approved model ids this project may use, after intersection. */
  allowedModelIds: string[];
  /**
   * Concurrency ceiling, or null when neither level set one (the engine
   * benchmark then applies). Never above the company's own figure.
   */
  maxConcurrentAgents: number | null;
  /** Spend ceiling, or null. The lower of the two levels. */
  spendLimitUsd: number | null;
  /** Rates for the model this project will run on, when the environment has them. */
  costProfile: AiCostProfile | null;
  /** True when no source code may leave the company's network. */
  sourceCodeConfinedToBoundary: boolean;
  /** Data classes AI must not receive, for the policy gate to honour. */
  restrictedDataClasses: string[];
  humanReviewRequired: boolean;
  /**
   * Why AI is unavailable or narrowed, in the customer's own words where they
   * supplied them. Rendered wherever the restriction changes an outcome, so a
   * plan is never quietly worse without saying why.
   */
  notes: string[];
}

const NO_ENVIRONMENT: ResolvedAiPosture = {
  aiToolingAvailable: true,
  allowedModelIds: [],
  maxConcurrentAgents: null,
  spendLimitUsd: null,
  costProfile: null,
  sourceCodeConfinedToBoundary: false,
  restrictedDataClasses: [],
  humanReviewRequired: true,
  notes: [],
};

export function resolveAiPosture(
  environment: CompanyAiEnvironment | undefined,
  restriction: ProjectAiRestriction | undefined,
  /**
   * The legacy two-state flag. Still authoritative when no posture is
   * declared, so stored analyses and the existing Edit-inputs control keep
   * behaving exactly as they do.
   */
  legacyAiToolingAvailable?: boolean,
): ResolvedAiPosture {
  const posture: ProjectAiPosture | undefined = restriction?.posture;

  if (environment === undefined) {
    return {
      ...NO_ENVIRONMENT,
      aiToolingAvailable:
        posture === "no_ai" ? false : (legacyAiToolingAvailable ?? true),
      humanReviewRequired: true,
      notes:
        posture === "no_ai"
          ? [restriction?.reason ?? "This project was set to use no AI."]
          : [],
    };
  }

  const notes: string[] = [];

  if (posture === "no_ai") {
    return {
      ...NO_ENVIRONMENT,
      aiToolingAvailable: false,
      humanReviewRequired: environment.handling.humanReviewRequired,
      restrictedDataClasses: environment.handling.restrictedDataClasses,
      sourceCodeConfinedToBoundary: !environment.handling.sourceCodeMayLeaveBoundary,
      notes: [restriction?.reason ?? "This project was set to use no AI."],
    };
  }

  // Source-code handling: the company's rule, which a project may tighten.
  const sourceCodeConfined =
    !environment.handling.sourceCodeMayLeaveBoundary ||
    restriction?.sourceCodeMayLeaveBoundary === false;
  if (sourceCodeConfined && environment.handling.sourceCodeMayLeaveBoundary) {
    notes.push(
      restriction?.reason ??
        "This project keeps source code inside your network, so only privately deployed or self-hosted models are eligible.",
    );
  }

  // Eligible models: approved, then filtered by source-code handling, then
  // intersected with any project allow-list. Intersection rather than
  // replacement is what stops a project naming a model nobody approved.
  let eligible = environment.approvedModels;
  if (sourceCodeConfined) {
    const before = eligible.length;
    eligible = eligible.filter((model) => model.deployment !== "external_api");
    if (eligible.length < before) {
      notes.push(
        `${before - eligible.length} approved model(s) are not eligible here because they run outside your network.`,
      );
    }
  }
  if (restriction?.allowedModelIds && restriction.allowedModelIds.length > 0) {
    const allowed = new Set(restriction.allowedModelIds);
    const before = eligible.length;
    eligible = eligible.filter((model) => allowed.has(model.id));
    if (eligible.length < before) {
      notes.push(
        restriction.reason ?? "This project is restricted to a subset of your approved models.",
      );
    }
  }

  const aiToolingAvailable =
    legacyAiToolingAvailable === false
      ? false
      : environment.approvedModels.length === 0
        ? (legacyAiToolingAvailable ?? true)
        : eligible.length > 0;

  if (environment.approvedModels.length > 0 && eligible.length === 0) {
    notes.push(
      "No approved model is eligible under this project's restrictions, so the plans below are all-human.",
    );
  }

  return {
    aiToolingAvailable,
    allowedModelIds: eligible.map((model) => model.id),
    maxConcurrentAgents: lowerOf(
      environment.operatingLimits.maxConcurrentAgents,
      restriction?.maxConcurrentAgents,
    ),
    spendLimitUsd: lowerOf(
      environment.operatingLimits.projectSpendLimitUsd,
      restriction?.spendLimitUsd,
    ),
    costProfile: costProfileFor(environment, eligible[0]?.id),
    sourceCodeConfinedToBoundary: sourceCodeConfined,
    restrictedDataClasses: environment.handling.restrictedDataClasses,
    humanReviewRequired: environment.handling.humanReviewRequired,
    notes,
  };
}

/** The lower of two optional ceilings; null when neither is set. */
function lowerOf(company: number | undefined, project: number | undefined): number | null {
  const values = [company, project].filter((n): n is number => typeof n === "number");
  return values.length === 0 ? null : Math.min(...values);
}

/**
 * The cost profile the engine should price with: the chosen model's own rates
 * when it has them, otherwise the company's commercial terms expressed in the
 * shape Layer 2 already consumes.
 *
 * Deliberately returns null rather than an empty object when the environment
 * says nothing about money. `resolveAiCostProfile` labels rates
 * `customer_input` whenever a profile object exists AT ALL, so handing it `{}`
 * would make the estimate claim rates the customer never gave.
 */
function costProfileFor(
  environment: CompanyAiEnvironment,
  modelId: string | undefined,
): AiCostProfile | null {
  const model = environment.approvedModels.find((m) => m.id === modelId);
  if (model?.costProfile) return model.costProfile;

  const terms = environment.commercialTerms;
  const profile: AiCostProfile = {};
  if (terms.enterpriseDiscountPct !== undefined) profile.discountPct = terms.enterpriseDiscountPct;
  if (terms.internalInferencePerAgentHourUsd !== undefined) {
    profile.internalComputePerAgentHourUsd = terms.internalInferencePerAgentHourUsd;
  }
  if (terms.committedSpendUsd !== undefined && terms.committedSpendUsd > 0) {
    profile.committedSpend = true;
  }
  const subscription = monthlyToolSpend(environment);
  if (subscription > 0) profile.subscriptionMonthlyUsd = subscription;

  return Object.keys(profile).length > 0 ? profile : null;
}

/**
 * Monthly cost of having the tooling at all: seats plus flat platform fees
 * plus reserved capacity. Charged whether or not this project uses it, which
 * is exactly why the engine allocates a SHARE of it rather than adding it
 * whole to every plan.
 */
export function monthlyToolSpend(environment: CompanyAiEnvironment): number {
  const tools = environment.approvedTools.reduce((sum, tool) => {
    const seats = (tool.seatMonthlyUsd ?? 0) * (tool.seats ?? 0);
    return sum + seats + (tool.platformMonthlyUsd ?? 0);
  }, 0);
  return tools + (environment.commercialTerms.reservedCapacityMonthlyUsd ?? 0);
}

/**
 * Plain-language description of what this company has approved, for the
 * customer surface. No internal vocabulary, no counts a reader has to
 * interpret, and honest when nothing is configured.
 */
export function describeAiEnvironment(environment: CompanyAiEnvironment | undefined): string {
  if (!environment || environment.approvedModels.length === 0) {
    return "No approved AI models are recorded for this company, so plans are priced against published rates and the engine's own operating benchmarks.";
  }
  const models = environment.approvedModels.length;
  const providers = new Set(environment.approvedModels.map((m) => m.provider)).size;
  const internal = environment.approvedModels.filter(
    (m) => m.deployment !== "external_api",
  ).length;
  const parts = [
    `${models} approved model${models === 1 ? "" : "s"} across ${providers} provider${providers === 1 ? "" : "s"}`,
  ];
  if (internal > 0) {
    parts.push(`${internal} of them running inside your own network`);
  }
  if (environment.operatingLimits.maxConcurrentAgents !== undefined) {
    parts.push(`at most ${environment.operatingLimits.maxConcurrentAgents} agents at once`);
  }
  if (!environment.handling.sourceCodeMayLeaveBoundary) {
    parts.push("source code stays inside your network");
  }
  return `${parts.join(", ")}.`;
}
