/**
 * Human-readable decision brief renderer for the Markdown report export.
 *
 * Pure formatting over already-computed analysis data: nothing here runs an
 * engine or invents a number. The JSON export format keeps the raw payload;
 * this module owns the "document you show a client" — goal-titled, decision-
 * attributed, currency-formatted, with the recommendation first and the
 * per-bucket cost table the CFO asks for.
 */
import { groupAssumptions } from "./assumption-presentation";
import {
  scenarioDisplayName,
  type AssumptionSchema,
  type PublicExecutionPlan,
  type PublicScenarioSet,
  type RecomputeOverrides,
  type SensitivityResultSchema,
} from "@cba/contracts";
import type { z } from "zod";

type Assumption = z.infer<typeof AssumptionSchema>;
type SensitivityResult = z.infer<typeof SensitivityResultSchema>;

export interface BriefReviewDecision {
  decision: string;
  reasonCode: string;
  reason: string;
  selectedOption: string | null;
  reviewerName: string;
  createdAt: Date | string;
}

export interface DecisionBriefInput {
  goal: string;
  analysisId: string;
  analysisCreatedAt: Date | string;
  exportedAt: Date | string;
  exportedBy: { name: string; email: string };
  /** Analysis-level blended confidence (0.4 completeness + 0.6 plan). */
  overallConfidence: number;
  completenessScore: number;
  reviewStatus: string;
  scenarioSet: PublicScenarioSet;
  sensitivity: SensitivityResult[];
  assumptions: Assumption[];
  warnings: string[];
  /** Newest first. */
  decisions: BriefReviewDecision[];
  /** Version lineage; null parentId = original analysis. */
  parentId: string | null;
  parentGoal: string | null;
  overrides: RecomputeOverrides | null;
  /**
   * The deadline the engine enforced for this analysis (override-aware),
   * in weeks; null/absent = no deadline. Drives the deadline-risk note on
   * the recommendation (audit BL-51).
   */
  deadlineWeeks?: number | null;
}

// ---------------------------------------------------------------------------
// Formatting helpers
// ---------------------------------------------------------------------------

const usdFormat = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

export function formatBriefUsd(value: number): string {
  return usdFormat.format(value);
}

function formatWeeks(value: number): string {
  return `${Math.round(value * 100) / 100}w`;
}

function formatDate(value: Date | string): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat("en-US", { dateStyle: "medium" }).format(date);
}

function confidenceBand(value: number): string {
  if (value >= 0.85) return "Strong";
  if (value >= 0.7) return "Moderate";
  if (value >= 0.5) return "Low";
  return "Insufficient";
}

const DECISION_LABEL: Record<string, string> = {
  approve: "Approved",
  reject: "Rejected",
  override: "Overridden",
  request_info: "Information requested",
};

/** "Reviewer capacity ×1.5", "Deadline 12 weeks", … for a brief line. */
export function describeOverrides(overrides: RecomputeOverrides | null): string[] {
  if (!overrides) return [];
  const parts: string[] = [];
  const multiplierLabels: Array<[keyof RecomputeOverrides, string]> = [
    ["laborRateMultiplier", "Labor rates"],
    ["effortMultiplier", "Effort estimates"],
    ["aiSuitabilityMultiplier", "AI suitability"],
    ["aiPriceMultiplier", "AI model price"],
    ["reviewerCapacityMultiplier", "Reviewer capacity"],
    ["mentorCapacityMultiplier", "Mentor capacity"],
    ["uncertaintyMultiplier", "Uncertainty spread"],
  ];
  for (const [key, label] of multiplierLabels) {
    const value = overrides[key];
    if (typeof value === "number") parts.push(`${label} ×${value}`);
  }
  if (overrides.scopePct !== undefined) {
    parts.push(`Scope ${Math.round(overrides.scopePct * 100)}%`);
  }
  if (overrides.budgetUsd !== undefined) {
    parts.push(
      overrides.budgetUsd === null
        ? "Budget removed"
        : `Budget ${formatBriefUsd(overrides.budgetUsd)}`,
    );
  }
  if (overrides.deadlineWeeks !== undefined) {
    parts.push(
      overrides.deadlineWeeks === null
        ? "Deadline removed"
        : `Deadline ${overrides.deadlineWeeks} weeks`,
    );
  }
  if (overrides.riskTolerance !== undefined) {
    parts.push(`Risk tolerance ${overrides.riskTolerance}`);
  }
  if (overrides.aiToolingAvailable !== undefined) {
    parts.push(overrides.aiToolingAvailable ? "AI tooling available" : "AI tooling unavailable");
  }
  return parts;
}

/**
 * Deadline-risk note for a recommended plan (audit BL-51): a deterministic
 * comparison of the plan's already-displayed duration range against the
 * deadline the engine enforced. Returns null when there is no deadline or
 * the whole range fits. Pure presentation — it states facts about existing
 * numbers and computes nothing new. Shared by the scenario card and the
 * exported decision brief so both surfaces say the same sentence.
 */
export function deadlineRiskSentence(
  deadlineWeeks: number | null | undefined,
  durationWeeks: { optimistic: number; expected: number; pessimistic: number },
): string | null {
  if (deadlineWeeks === null || deadlineWeeks === undefined) return null;
  const round2 = (value: number) => Math.round(value * 100) / 100;
  const deadlineLabel = `${round2(deadlineWeeks)}-week deadline`;
  if (durationWeeks.expected > deadlineWeeks) {
    return `Deadline risk: expected duration ${formatWeeks(durationWeeks.expected)} exceeds the ${deadlineLabel} by ${round2(durationWeeks.expected - deadlineWeeks)} weeks.`;
  }
  if (durationWeeks.pessimistic > deadlineWeeks) {
    return `Deadline risk: expected duration ${formatWeeks(durationWeeks.expected)} meets the ${deadlineLabel}; pessimistic duration ${formatWeeks(durationWeeks.pessimistic)} exceeds it by ${round2(durationWeeks.pessimistic - deadlineWeeks)} weeks.`;
  }
  return null;
}

const COST_BUCKETS: Array<[keyof PublicExecutionPlan["cost"] & string, string]> = [
  ["labor", "Engineering labor"],
  ["ai", "AI usage (tokens)"],
  ["mentor", "Mentoring time"],
  ["reviewer", "Reviewer time"],
  ["qa", "QA time"],
  ["securityReview", "Security review"],
  ["coordination", "Coordination overhead"],
  ["rework", "Rework"],
];

/**
 * Whole-dollar bucket display that reconciles exactly: the engine's buckets
 * sum to the total to the cent, but rounding each bucket independently can
 * drift the visible sum by a dollar or two. Largest-remainder allocation
 * keeps every displayed bucket within $1 of its raw value while the
 * displayed buckets sum exactly to the displayed (rounded) total.
 * Presentation only — raw engine values are untouched.
 */
export function allocateWholeDollars(values: number[], total: number): number[] {
  const target = Math.round(total);
  const floors = values.map((value) => Math.floor(value));
  const allocated = [...floors];
  let remainder = target - floors.reduce((sum, value) => sum + value, 0);
  const byFraction = values
    .map((value, index) => ({ index, fraction: value - Math.floor(value) }))
    .sort((a, b) => b.fraction - a.fraction);
  for (let i = 0; remainder > 0 && i < byFraction.length; i += 1, remainder -= 1) {
    allocated[byFraction[i].index] += 1;
  }
  // Degenerate inputs (buckets not actually summing to total): absorb any
  // leftover in the largest bucket so the table still reconciles.
  if (remainder !== 0) {
    const largest = values.indexOf(Math.max(...values));
    allocated[largest === -1 ? 0 : largest] += remainder;
  }
  return allocated;
}

function markdownTable(headers: string[], rows: string[][]): string[] {
  return [
    `| ${headers.join(" | ")} |`,
    `| ${headers.map(() => "---").join(" | ")} |`,
    ...rows.map((row) => `| ${row.join(" | ")} |`),
  ];
}

const PROVENANCE_LABEL: Record<Assumption["provenance"], string> = {
  company_provided: "company provided",
  integration_imported: "imported from integration",
  historical_measurement: "historical measurement",
  configured_assumption: "configured assumption",
  llm_inferred: "AI inferred",
  calculated: "calculated",
};

// ---------------------------------------------------------------------------
// Renderer
// ---------------------------------------------------------------------------

export function renderDecisionBrief(input: DecisionBriefInput): string {
  const lines: string[] = [];
  const { scenarioSet } = input;
  const recommended =
    scenarioSet.candidates.find((plan) => plan.id === scenarioSet.recommendedPlanId) ?? null;

  lines.push(`# ${input.goal}`);
  lines.push("");
  lines.push("Decision Support Report");
  lines.push("");
  lines.push("> Decision support only. Not an automated hiring or employment decision.");
  lines.push("");

  // --- Metadata block ---
  lines.push(
    `- **Exported:** ${formatDate(input.exportedAt)} by ${input.exportedBy.name} (${input.exportedBy.email})`,
  );
  lines.push(`- **Analysis:** created ${formatDate(input.analysisCreatedAt)} (id \`${input.analysisId}\`)`);

  const latest = input.decisions[0];
  if (latest) {
    const label = DECISION_LABEL[latest.decision] ?? latest.decision;
    lines.push(
      `- **Decision:** ${label} by ${latest.reviewerName} on ${formatDate(latest.createdAt)} — reason code: ${latest.reasonCode}`,
    );
    lines.push(`  - Rationale: ${latest.reason}`);
    if (latest.selectedOption) {
      lines.push(`  - Adopted option: ${scenarioDisplayName(latest.selectedOption)}`);
    }
  } else {
    lines.push(`- **Decision:** none recorded (review status: ${input.reviewStatus})`);
  }

  if (input.parentId) {
    const overrideParts = describeOverrides(input.overrides);
    const overridesText =
      overrideParts.length > 0
        ? `with overrides: ${overrideParts.join("; ")}`
        : "with no overrides (identical-input replay)";
    const parentLabel = input.parentGoal ? `"${input.parentGoal}"` : `\`${input.parentId}\``;
    lines.push(`- **Version:** recomputed from ${parentLabel} ${overridesText}`);
  } else {
    lines.push("- **Version:** original analysis (no recompute overrides)");
  }

  lines.push(
    `- **Overall confidence:** ${input.overallConfidence.toFixed(2)} (${confidenceBand(input.overallConfidence)})` +
      (recommended
        ? ` — blends inputs completeness (${input.completenessScore.toFixed(2)}, weighted 40%) with the recommended option's plan confidence (${recommended.confidence.toFixed(2)}, weighted 60%).`
        : "."),
  );
  lines.push("");

  // --- Recommendation ---
  lines.push("## Recommendation");
  if (recommended) {
    lines.push(
      `**${scenarioDisplayName(recommended.id)}** — ${recommended.label}. Expected cost ${formatBriefUsd(recommended.cost.total.expected)} (optimistic ${formatBriefUsd(recommended.cost.total.optimistic)} – pessimistic ${formatBriefUsd(recommended.cost.total.pessimistic)}), expected duration ${formatWeeks(recommended.durationWeeks.expected)} (${formatWeeks(recommended.durationWeeks.optimistic)}–${formatWeeks(recommended.durationWeeks.pessimistic)}). Plan confidence ${recommended.confidence.toFixed(2)} (${confidenceBand(recommended.confidence)}).`,
    );
    // Deadline-risk note (audit BL-51): the pessimistic-vs-deadline
    // relationship, stated whenever the enforced deadline is at risk.
    const deadlineNote = deadlineRiskSentence(input.deadlineWeeks, recommended.durationWeeks);
    if (deadlineNote) {
      lines.push("");
      lines.push(deadlineNote);
    }
  } else {
    lines.push(
      "No policy-valid plan exists for this input. See the ranked options and warnings below for the binding constraints.",
    );
  }
  lines.push("");
  lines.push("Decision support only: staffing recommendations require human review.");
  lines.push("");

  // --- Ranked options ---
  lines.push("## Ranked options");
  lines.push(
    "Recommended option first; remaining options ordered by expected cost. The recommendation is the engine's balanced pick across expected cost, duration, and risk on the Pareto front (weights follow the organization's risk tolerance).",
  );
  lines.push("");
  const ordered: PublicExecutionPlan[] = [
    ...(recommended ? [recommended] : []),
    ...scenarioSet.candidates
      .filter((plan) => plan.id !== scenarioSet.recommendedPlanId)
      .sort((a, b) => a.cost.total.expected - b.cost.total.expected),
  ];
  lines.push(
    ...markdownTable(
      [
        "Rank",
        "Option",
        "Expected cost",
        "Cost range (optimistic–pessimistic)",
        "Expected duration",
        "Risk",
        "Plan confidence",
      ],
      ordered.map((plan, index) => [
        String(index + 1) + (plan.id === scenarioSet.recommendedPlanId ? " (recommended)" : ""),
        scenarioDisplayName(plan.id),
        formatBriefUsd(plan.cost.total.expected),
        `${formatBriefUsd(plan.cost.total.optimistic)} – ${formatBriefUsd(plan.cost.total.pessimistic)}`,
        formatWeeks(plan.durationWeeks.expected),
        plan.risk.toFixed(2),
        plan.confidence.toFixed(2),
      ]),
    ),
  );
  lines.push("");

  // --- Cost breakdown for the recommended option ---
  if (recommended) {
    const bucketTriplets = COST_BUCKETS.map(
      ([key]) => recommended.cost[key] as PublicExecutionPlan["cost"]["labor"],
    );
    const columns = (["optimistic", "expected", "pessimistic"] as const).map((band) =>
      allocateWholeDollars(
        bucketTriplets.map((triplet) => triplet[band]),
        recommended.cost.total[band],
      ),
    );
    lines.push(`## Cost breakdown — ${scenarioDisplayName(recommended.id)}`);
    lines.push(
      ...markdownTable(
        ["Cost bucket", "Optimistic", "Expected", "Pessimistic"],
        [
          ...COST_BUCKETS.map(([, label], bucketIndex) => [
            label,
            formatBriefUsd(columns[0][bucketIndex]),
            formatBriefUsd(columns[1][bucketIndex]),
            formatBriefUsd(columns[2][bucketIndex]),
          ]),
          [
            "**Total**",
            `**${formatBriefUsd(recommended.cost.total.optimistic)}**`,
            `**${formatBriefUsd(recommended.cost.total.expected)}**`,
            `**${formatBriefUsd(recommended.cost.total.pessimistic)}**`,
          ],
        ],
      ),
    );
    lines.push("");
  }

  // --- Sensitivity ---
  if (input.sensitivity.length > 0) {
    lines.push("## Sensitivity");
    const flips = input.sensitivity.filter((row) => row.flipMultiplier !== null);
    if (flips.length > 0) {
      for (const flip of flips) {
        lines.push(
          `- ${flip.description.replace(/\.$/, "")}: at ×${(flip.flipMultiplier as number).toFixed(2)} of the current value, the recommendation flips.`,
        );
      }
    } else {
      lines.push("- No tested variable flips the recommendation within the tested range.");
    }
    lines.push("");
    lines.push(
      ...markdownTable(
        ["Variable", "Description", "Flip multiplier", "Max cost impact", "Max duration impact"],
        input.sensitivity.map((row) => [
          row.variable.replaceAll("_", " "),
          row.description,
          row.flipMultiplier === null ? "No flip within tested range" : `×${row.flipMultiplier.toFixed(2)}`,
          `${Math.round(row.maxCostImpactPct * 100)}%`,
          `${Math.round(row.maxDurationImpactPct * 100)}%`,
        ]),
      ),
    );
    lines.push("");
  }

  // --- Assumptions (grouped prose, no raw JSON) ---
  if (input.assumptions.length > 0) {
    lines.push("## Assumptions");
    for (const group of groupAssumptions(input.assumptions)) {
      // Family summaries already state their count in the text ("AI cost
      // for 32 work items: ..."); only identical-line groups need the
      // suffix (audit BL-18).
      const suffix = group.count > 1 && !group.items ? ` (applies to ${group.count} items)` : "";
      lines.push(`- ${group.text}${suffix} — ${PROVENANCE_LABEL[group.provenance]}`);
    }
    lines.push("");
  }

  // --- Warnings ---
  if (input.warnings.length > 0) {
    lines.push("## Warnings");
    for (const warning of input.warnings) lines.push(`- ${warning}`);
    lines.push("");
  }

  // --- Full decision history ---
  if (input.decisions.length > 0) {
    lines.push("## Review decision history");
    input.decisions.forEach((decision, index) => {
      const label = DECISION_LABEL[decision.decision] ?? decision.decision;
      const supersededSuffix = index === 0 && input.decisions.length > 1 ? " (current)" : "";
      lines.push(
        `- ${formatDate(decision.createdAt)} — ${label} by ${decision.reviewerName}${supersededSuffix}. Reason code: ${decision.reasonCode}. ${decision.reason}`,
      );
    });
    lines.push("");
  }

  return lines.join("\n").trimEnd() + "\n";
}
