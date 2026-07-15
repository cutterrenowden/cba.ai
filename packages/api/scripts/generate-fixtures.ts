/**
 * Generates the planning fixtures in packages/contracts/fixtures by running
 * the real deterministic engines (no DB, no LLM, fixed timestamps), so
 * fixtures are guaranteed to match actual engine behavior.
 *
 * Run: pnpm --filter @cba/api fixtures:planning
 * Review the git diff afterwards. Hand-authored fixtures (error-*, usage-*,
 * pricing-models, context-*) are not touched here except the ones listed.
 */
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import {
  buildCompanyContext,
  ContextImportSchema,
  loadFixture,
  SCHEMA_VERSION,
  type AnalysisResponse,
  type CompanyContext,
  type ContextImport,
} from "@cba/contracts";
import {
  generateScenarios,
  runPlanSensitivity,
  T,
  type PolicyContext,
  type ScenarioInputs,
  type WorkPacket,
  computeCapacityReport,
} from "@cba/core";

import { toPublicScenarioSet } from "../src/planning-map";

const fixturesDir = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "contracts", "fixtures");
const NOW = "2026-07-10T00:00:00.000Z";
const PRICING = { inputPer1M: 3, outputPer1M: 15 };

function write(name: string, value: unknown): void {
  writeFileSync(join(fixturesDir, `${name}.json`), `${JSON.stringify(value, null, 2)}\n`);
  console.log(`wrote ${name}.json`);
}

/** Wrap a payload in the success response envelope used by /api/v1. */
function envelope(data: unknown): { schemaVersion: string; data: unknown } {
  return { schemaVersion: SCHEMA_VERSION, data };
}

// --- Shared inputs from the context template -------------------------------

const template: ContextImport = ContextImportSchema.parse(loadFixture("context-import-template"));
const fullContext: CompanyContext = buildCompanyContext(template, NOW);

function packetsFromTemplate(): WorkPacket[] {
  return template.work.items.map((item) => ({
    id: item.externalKey ?? item.title,
    taskRefs: [item.externalKey ?? item.title],
    category: item.labels[0] ?? "general",
    effortHours: item.estimatedHours ?? T.fromNumber((item.storyPoints ?? 5) * 6, 1.5),
    aiSuitability: item.securitySensitivity === "high" ? 0.1 : item.securitySensitivity === "medium" ? 0.3 : 0.6,
    requiredSkills: item.labels,
    securitySensitivity: item.securitySensitivity,
    blastRadius: item.blastRadius,
    dependencies: item.dependencies,
  }));
}

function policyContext(overrides: Partial<PolicyContext> = {}): PolicyContext {
  const capacity = computeCapacityReport({
    profiles: template.team.resourceProfiles,
    plans: [],
    packets: packetsFromTemplate(),
    horizonWeeks: 12,
  });
  return {
    riskTolerance: template.org.riskTolerance ?? "medium",
    allowAiOnSecuritySensitive: false,
    budgetUsd: null,
    deadlineWeeks: null,
    mentorHoursPerWeekAvailable: capacity.internPlanning.mentorHoursPerWeekAvailable,
    reviewerHoursPerWeekAvailable: capacity.reviewer.availableHoursPerWeek,
    maxSupportedInterns: capacity.internPlanning.recommendedInternRange[1],
    prohibitedDataDetected: false,
    ...overrides,
  };
}

function scenarioInputs(overrides: Partial<ScenarioInputs> = {}): ScenarioInputs {
  return {
    packets: packetsFromTemplate(),
    profiles: template.team.resourceProfiles,
    aiPricing: PRICING,
    policy: policyContext(),
    ...overrides,
  };
}

function analysisResponse(
  id: string,
  goal: string,
  inputs: ScenarioInputs,
  context: CompanyContext,
  extras: Partial<AnalysisResponse> = {},
): AnalysisResponse {
  const set = generateScenarios(inputs);
  const publicSet = toPublicScenarioSet(set);
  const sensitivity = runPlanSensitivity(inputs);
  const recommended = set.candidates.find((c) => c.plan.id === set.recommendedPlanId);
  const requiresHumanReview = recommended?.policy.requiresHumanReview ?? true;
  const status = set.candidates.length === 0 ? "failed" : requiresHumanReview ? "review_required" : "complete";
  const confidence = recommended
    ? Math.round((0.4 * context.completenessScore + 0.6 * recommended.confidence) * 1000) / 1000
    : 0.2;
  return {
    id,
    goal,
    status,
    scenarioSet: publicSet,
    sensitivity,
    clarifications: context.missingFacts.map((path) => ({
      question: `Provide ${path} in company context.`,
      relatedPath: path,
      reason: "Missing context lowers plan confidence; it is never treated as fact.",
    })),
    assumptions: (recommended?.cost.assumptions ?? []).map((text) => ({
      text,
      provenance: "calculated" as const,
    })),
    warnings: [...(recommended?.warnings ?? []), ...set.warnings],
    confidence,
    completenessScore: context.completenessScore,
    contextSnapshotAt: context.updatedAt,
    pricingFetchedAt: NOW,
    includedDataCategories: [],
    requiresHumanReview,
    reviewStatus: requiresHumanReview ? "pending" : "not_required",
    createdAt: NOW,
    ...extras,
  };
}

// --- analysis-success + named scenario cards --------------------------------

const success = analysisResponse("fx-analysis-success", "Ship portal v2 before the fall conference", scenarioInputs(), fullContext);
write("analysis-success", envelope(success));
write("scenarios-multiple-staffing", envelope(success.scenarioSet));

for (const [card, fixture] of [
  ["cheapest", "scenario-cheapest"],
  ["fastest", "scenario-fastest"],
  ["lowest_risk", "scenario-lowest-risk"],
  ["balanced", "scenario-balanced-recommendation"],
  ["ai_heavy", "scenario-ai-heavy"],
  ["engineer_heavy", "scenario-engineer-heavy"],
  ["intern_friendly", "scenario-intern-friendly"],
] as const) {
  const planId = success.scenarioSet.named[card];
  const plan = success.scenarioSet.candidates.find((c) => c.id === planId);
  if (!plan) {
    console.warn(`named card ${card} missing from generated set; fixture skipped`);
    continue;
  }
  write(fixture, { schemaVersion: SCHEMA_VERSION, plan });
}

// --- Capacity-violation scenarios (rejected plans with reasons) -------------

const tightMentors = analysisResponse(
  "fx-mentor-bottleneck",
  "Staff the portal work with an intern pod",
  scenarioInputs({ policy: policyContext({ mentorHoursPerWeekAvailable: 0.5, maxSupportedInterns: 0 }) }),
  fullContext,
);
const mentorRejected = tightMentors.scenarioSet.rejected.find((p) =>
  p.rejectionReasons.some((r) => r.code === "MENTOR_CAPACITY_EXCEEDED" || r.code === "TOO_MANY_INTERNS"),
);
write("scenario-insufficient-mentor-capacity", { schemaVersion: SCHEMA_VERSION, plan: mentorRejected });
const tooManyInterns = tightMentors.scenarioSet.rejected.find((p) =>
  p.rejectionReasons.some((r) => r.code === "TOO_MANY_INTERNS"),
);
write("scenario-too-many-interns", { schemaVersion: SCHEMA_VERSION, plan: tooManyInterns });

const tightReviewers = analysisResponse(
  "fx-reviewer-bottleneck",
  "AI-heavy delivery with no reviewer capacity",
  scenarioInputs({ policy: policyContext({ reviewerHoursPerWeekAvailable: 0.1 }) }),
  fullContext,
);
const reviewerRejected = tightReviewers.scenarioSet.rejected.find((p) =>
  p.rejectionReasons.some((r) => r.code === "REVIEWER_CAPACITY_EXCEEDED"),
);
write("scenario-insufficient-reviewer-capacity", { schemaVersion: SCHEMA_VERSION, plan: reviewerRejected });

// --- No viable plan ----------------------------------------------------------

write(
  "analysis-no-viable-plan",
  envelope(analysisResponse(
    "fx-no-viable-plan",
    "Ship everything in three days for one dollar",
    scenarioInputs({ policy: policyContext({ budgetUsd: 1, deadlineWeeks: 0.05 }) }),
    fullContext,
  )),
);

// --- Missing information / low confidence ------------------------------------

const sparseImport = ContextImportSchema.parse({
  schemaVersion: SCHEMA_VERSION,
  work: { items: [{ title: "Migrate exports to the new PDF service" }] },
  team: {
    resourceProfiles: [
      {
        label: "Mid engineers",
        type: "engineer",
        level: "mid",
        headcount: 2,
        availabilityPct: 0.85,
        allocationPct: 0.4,
        maxConcurrency: 2,
        hourlyCostUsd: { optimistic: 70, expected: 82, pessimistic: 95 },
        skills: [],
        reviewHoursPerWeek: 3,
      },
    ],
  },
});
const sparseContext = buildCompanyContext(sparseImport, NOW);
const sparsePackets: WorkPacket[] = [
  {
    id: "ITEM-1",
    taskRefs: ["ITEM-1"],
    category: "general",
    effortHours: T.fromNumber(32, 2),
    aiSuitability: 0.6,
    requiredSkills: [],
    securitySensitivity: "none",
    dependencies: [],
  },
];
const sparseCapacity = computeCapacityReport({
  profiles: sparseImport.team.resourceProfiles,
  plans: [],
  horizonWeeks: 12,
});
const sparseInputs: ScenarioInputs = {
  packets: sparsePackets,
  profiles: sparseImport.team.resourceProfiles,
  aiPricing: null,
  policy: {
    riskTolerance: "medium",
    allowAiOnSecuritySensitive: false,
    budgetUsd: null,
    deadlineWeeks: null,
    mentorHoursPerWeekAvailable: sparseCapacity.internPlanning.mentorHoursPerWeekAvailable,
    reviewerHoursPerWeekAvailable: sparseCapacity.reviewer.availableHoursPerWeek,
    maxSupportedInterns: 0,
    prohibitedDataDetected: false,
  },
};
const missingInfo = analysisResponse(
  "fx-missing-information",
  "Migrate exports",
  sparseInputs,
  sparseContext,
  { pricingFetchedAt: null },
);
missingInfo.clarifications.push({
  question: 'Estimate effort for "Migrate exports to the new PDF service" (ITEM-1).',
  relatedPath: "work.items.ITEM-1",
  reason: "No estimate provided; defaulted to 32h expected with widened uncertainty.",
});
write("analysis-missing-information", envelope(missingInfo));
write("analysis-low-confidence", envelope({ ...missingInfo, id: "fx-low-confidence" }));

// --- Conflicting information --------------------------------------------------

const contradictoryContext = loadFixture<CompanyContext>("context-contradictory");
const conflicting = analysisResponse(
  "fx-conflicting-information",
  "Plan the portal work with conflicting mentor capacity data",
  scenarioInputs(),
  contradictoryContext,
);
conflicting.warnings = [
  "team.mentorCapacity is contradictory (company import says 8 h/wk, HRIS sync says 3 h/wk); the more conservative value was used.",
  ...conflicting.warnings,
];
write("analysis-conflicting-information", envelope(conflicting));

// --- Pricing unavailable -------------------------------------------------------

const pricingDown = analysisResponse(
  "fx-pricing-unavailable",
  "Plan with pricing snapshot unavailable",
  scenarioInputs({ aiPricing: null }),
  fullContext,
  { pricingFetchedAt: null },
);
pricingDown.warnings = [
  "Model pricing unavailable (snapshot not readable); AI costs use fallback blended rates.",
  ...pricingDown.warnings,
];
write("pricing-unavailable", envelope(pricingDown));

// --- High-risk approval required ----------------------------------------------

const securityHeavy = scenarioInputs({
  packets: packetsFromTemplate().map((p) => ({ ...p, securitySensitivity: "high" as const, aiSuitability: 0.8 })),
  policy: policyContext({ allowAiOnSecuritySensitive: true }),
});
write(
  "analysis-high-risk-approval-required",
  envelope(analysisResponse("fx-high-risk", "Rebuild authentication with AI assistance", securityHeavy, fullContext)),
);

// --- Approved / rejected lifecycle states --------------------------------------

write("analysis-approved", envelope({ ...success, id: "fx-analysis-approved", reviewStatus: "approved" }));
write("analysis-rejected", envelope({ ...success, id: "fx-analysis-rejected", reviewStatus: "rejected" }));

// --- Standalone capacity report -----------------------------------------------

const capacityReport = computeCapacityReport({
  profiles: template.team.resourceProfiles,
  plans: [],
  packets: packetsFromTemplate(),
  horizonWeeks: 12,
});
write("capacity-report", envelope(capacityReport));

console.log("done");
