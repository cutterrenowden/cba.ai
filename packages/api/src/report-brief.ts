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
  type EvidenceSummary,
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
  /**
   * Evidence summary (1.6.0): drives the basis line, the provisional
   * standing, and the confirm-before-approval next action. Optional so
   * pre-1.6.0 callers keep rendering.
   */
  evidence?: EvidenceSummary | null;
  /** Effective date of the AI pricing snapshot the analysis was priced with. */
  pricingFetchedAt?: Date | string | null;
  /** PLAN_ENGINE_VERSION stamped on the analysis (null on legacy rows). */
  engineVersion?: string | null;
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

/**
 * Risk presented as a band, never a bare decimal: the underlying value is
 * a documented composite index (AI/intern effort share, security-sensitive
 * assignment, schedule spread), not a probability. Thresholds match the
 * client's scenario cards so the vocabulary is identical everywhere.
 */
function riskBand(risk: number): string {
  if (risk >= 0.5) return "High";
  if (risk >= 0.25) return "Moderate";
  return "Low";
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
  // Answer-driven overrides (rescue iteration 2): a version created from
  // question answers used to fall through every branch above and be
  // narrated as "no overrides (identical-input replay)" while its numbers
  // visibly changed — the version system answering "what changed?" falsely
  // (evaluator panel P1, confirmed by four roles + skeptic).
  if (overrides.itemEffortHours && Object.keys(overrides.itemEffortHours).length > 0) {
    const n = Object.keys(overrides.itemEffortHours).length;
    parts.push(`Answered effort estimates for ${n} ${n === 1 ? "item" : "items"}`);
  }
  if (overrides.reviewCapacityHoursPerWeek !== undefined) {
    parts.push(`Review capacity ${overrides.reviewCapacityHoursPerWeek} h/week (declared)`);
  }
  if (overrides.addDependencies && overrides.addDependencies.length > 0) {
    const n = overrides.addDependencies.length;
    parts.push(`${n} confirmed ${n === 1 ? "dependency" : "dependencies"} added`);
  }
  if (overrides.answersApplied !== undefined && overrides.answersApplied > 0) {
    parts.push(`${overrides.answersApplied} saved ${overrides.answersApplied === 1 ? "answer" : "answers"} applied`);
  }
  if (overrides.answersRecorded !== undefined && overrides.answersRecorded > 0) {
    // Free-text answers inform reviewers; they never move the numbers —
    // saying "applied" for them overclaimed (iteration-3 P1).
    parts.push(
      `${overrides.answersRecorded} ${overrides.answersRecorded === 1 ? "answer" : "answers"} recorded for reviewers (does not change the numbers)`,
    );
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
  const latest = input.decisions[0];

  lines.push(`# ${input.goal}`);
  lines.push("");
  lines.push(
    "> Decision support only — staffing recommendations require human review. Not an automated hiring or employment decision.",
  );
  lines.push("");

  // --- The decision first: plan, key reason, primary tradeoff, next action.
  //     Everything below this block is supporting detail.
  lines.push("## Decision");
  if (recommended) {
    const standingSuffix =
      input.evidence?.standing === "provisional" ? " Provisional — see the confirmations below." : "";
    lines.push(
      `**${scenarioDisplayName(recommended.id)}** — expected cost ${formatBriefUsd(recommended.cost.total.expected)}, expected duration ${formatWeeks(recommended.durationWeeks.expected)}.${standingSuffix}`,
    );
    lines.push("");
    lines.push(
      `Why this plan: the balanced pick across cost, schedule, and risk at your risk tolerance.` +
        (recommended.warnings.length > 0 ? ` ${recommended.warnings[0]}` : ""),
    );
    if (recommended.scopePct < 1 && (recommended.deferredPacketIds?.length ?? 0) > 0) {
      const deferred = recommended.deferredPacketIds!;
      lines.push("");
      lines.push(
        `Deferred at this scope (${deferred.length} ${deferred.length === 1 ? "item" : "items"}): ${deferred
          .slice(0, 8)
          .join(", ")}${deferred.length > 8 ? ` and ${deferred.length - 8} more` : ""} — lowest-priority work whose dependents are also deferred.`,
      );
    }
    if (input.evidence) {
      lines.push("");
      lines.push(`Evidence: ${input.evidence.basis}`);
      if (input.evidence.robustness === "holds") {
        lines.push("The recommendation holds across the tested sensitivity range.");
      } else if (input.evidence.robustness === "flips" && input.evidence.flipSummary) {
        lines.push(`Sensitivity: ${input.evidence.flipSummary}.`);
      }
    }

    // Primary tradeoff: name the strongest alternative and what you'd trade.
    const alternatives = scenarioSet.candidates.filter((plan) => plan.id !== recommended.id);
    if (alternatives.length > 0) {
      const cheapest = alternatives.reduce((best, plan) =>
        plan.cost.total.expected < best.cost.total.expected ? plan : best,
      );
      const contrast =
        cheapest.cost.total.expected < recommended.cost.total.expected ? cheapest : alternatives.reduce((best, plan) =>
          plan.durationWeeks.expected < best.durationWeeks.expected ? plan : best,
        );
      const costDelta = contrast.cost.total.expected - recommended.cost.total.expected;
      const weeksDelta = contrast.durationWeeks.expected - recommended.durationWeeks.expected;
      const costText =
        costDelta === 0
          ? "the same expected cost"
          : `${formatBriefUsd(Math.abs(costDelta))} ${costDelta < 0 ? "less" : "more"}`;
      const weeksText =
        Math.abs(weeksDelta) < 0.05
          ? "the same expected duration"
          : `${formatWeeks(Math.abs(weeksDelta))} ${weeksDelta < 0 ? "faster" : "slower"}`;
      lines.push("");
      lines.push(
        `Primary tradeoff: **${scenarioDisplayName(contrast.id)}** costs ${costText} and is ${weeksText}, at ${riskBand(contrast.risk).toLowerCase()} risk vs ${riskBand(recommended.risk).toLowerCase()}. Full comparison below.`,
      );
    }

    // Deadline-risk note (audit BL-51): the pessimistic-vs-deadline
    // relationship, stated whenever the enforced deadline is at risk.
    const deadlineNote = deadlineRiskSentence(input.deadlineWeeks, recommended.durationWeeks);
    if (deadlineNote) {
      lines.push("");
      lines.push(deadlineNote);
    }
  } else {
    lines.push(
      "No policy-valid plan exists for this input. The ranked options below carry the binding constraints.",
    );
  }

  // Next action: the review state decides it.
  lines.push("");
  if (latest) {
    const label = DECISION_LABEL[latest.decision] ?? latest.decision;
    lines.push(
      `Next action: none — ${label.toLowerCase()} by ${latest.reviewerName} on ${formatDate(latest.createdAt)} (reason code: ${latest.reasonCode}).`,
    );
    if (latest.selectedOption) {
      lines.push(`Adopted option: ${scenarioDisplayName(latest.selectedOption)}.`);
    }
    // A decision does not erase provisional standing: the headline says
    // "see the confirmations below", so they must exist even after
    // approval (fresh-reviewer finding: an approved-but-provisional brief
    // without the list read as a contradiction).
    const confirmations = input.evidence?.confirmBeforeApproval ?? [];
    if (input.evidence?.standing === "provisional" && confirmations.length > 0) {
      lines.push("Still provisional — confirm before relying on these numbers:");
      for (const item of confirmations) lines.push(`- ${item}`);
    }
  } else if (recommended) {
    const confirmations = input.evidence?.confirmBeforeApproval ?? [];
    if (input.evidence?.standing === "provisional" && confirmations.length > 0) {
      lines.push("Next action: confirm before approval —");
      for (const item of confirmations) lines.push(`- ${item}`);
      lines.push(
        `Then review and approve, reject, or override this analysis (review status: ${input.reviewStatus}).`,
      );
    } else {
      lines.push(
        `Next action: review and approve, reject, or override this analysis (review status: ${input.reviewStatus}).`,
      );
    }
  } else {
    lines.push(
      "Next action: relax the binding constraint (deadline, budget, capacity, or scope) and recompute.",
    );
  }
  lines.push("");

  // --- Ranked options ---
  lines.push("## Ranked options");
  lines.push(
    "Recommended first; the rest ordered by expected cost. Ranking follows the organization's risk tolerance.",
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
        "Duration range",
        "Risk",
      ],
      ordered.map((plan, index) => [
        String(index + 1) + (plan.id === scenarioSet.recommendedPlanId ? " (recommended)" : ""),
        scenarioDisplayName(plan.id),
        formatBriefUsd(plan.cost.total.expected),
        `${formatBriefUsd(plan.cost.total.optimistic)} – ${formatBriefUsd(plan.cost.total.pessimistic)}`,
        formatWeeks(plan.durationWeeks.expected),
        `${formatWeeks(plan.durationWeeks.optimistic)} – ${formatWeeks(plan.durationWeeks.pessimistic)}`,
        riskBand(plan.risk),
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

  // --- Provenance (auditability; deliberately last) ---
  lines.push("## Provenance");
  lines.push(
    `- Exported ${formatDate(input.exportedAt)} by ${input.exportedBy.name} (${input.exportedBy.email})`,
  );
  lines.push(`- Analysis created ${formatDate(input.analysisCreatedAt)} (id \`${input.analysisId}\`)`);
  if (input.parentId) {
    const overrideParts = describeOverrides(input.overrides);
    const overridesText =
      overrideParts.length > 0
        ? `with overrides: ${overrideParts.join("; ")}`
        : "with no overrides (identical-input replay)";
    const parentLabel = input.parentGoal ? `"${input.parentGoal}"` : `\`${input.parentId}\``;
    lines.push(`- Version: recomputed from ${parentLabel} ${overridesText}`);
  } else {
    lines.push("- Version: original analysis (no recompute overrides)");
  }
  if (input.pricingFetchedAt) {
    lines.push(
      `- AI token prices pinned from the pricing snapshot effective ${formatDate(input.pricingFetchedAt)}; recomputes replay these prices.`,
    );
  }
  if (input.engineVersion) {
    lines.push(`- Deterministic engine version ${input.engineVersion}.`);
  }
  lines.push(
    `- Inputs completeness ${Math.round(input.completenessScore * 100)}% (share of the weighted context facts the engine relies on that were provided).`,
  );
  lines.push(
    `- Internal review-gating index ${input.overallConfidence.toFixed(2)} — a heuristic (input completeness blended with estimate-range tightness), not a calibrated probability; recorded here for auditability only.`,
  );

  return lines.join("\n").trimEnd() + "\n";
}
