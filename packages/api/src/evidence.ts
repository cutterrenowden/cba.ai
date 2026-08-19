/**
 * Evidence summary: what actually supports an analysis, derived
 * deterministically from stored analysis state (packets, policy,
 * sensitivity, context snapshot, calibration assumptions). Pure — no DB,
 * no LLM — so it can be computed identically on the write path and when
 * re-reading old analyses.
 *
 * This replaces the customer-facing "Overall confidence 0.73 (Moderate)"
 * style presentation: those numbers were heuristics (estimate-spread
 * tightness blended with input completeness), not calibrated
 * probabilities, and reviewers reasonably read them as false precision.
 * The internal thresholds that drive review gating are unchanged; this
 * module only changes what the customer is told and how honestly.
 */
import type { AnalysisResponse, EvidenceSummary } from "@cba/contracts";
import type { PolicyContext, WorkPacket } from "@cba/core";

/** Human names for the weighted context-fact paths (jargon guard). */
const FRIENDLY_FACT_NAMES: Record<string, string> = {
  "org.goals": "your organization's goals",
  "org.priorities": "ranked priorities",
  "org.riskTolerance": "a risk tolerance",
  "org.budgets": "budgets",
  "org.deadlines": "deadlines",
  "org.aiUsagePolicy": "an AI-usage policy",
  "org.techStack": "your tech stack",
  "team.resourceProfiles": "team resource profiles (roles, headcount, rates)",
  "team.mentorCapacity": "weekly mentor capacity",
  "team.reviewCapacity": "weekly review capacity",
  "work.items": "backlog work items",
  "history.velocityPerWeek": "historical velocity",
  "history.cycleTimeHoursByCategory": "historical cycle times",
};

export function friendlyFactName(path: string): string {
  return FRIENDLY_FACT_NAMES[path] ?? path.replace(/[._]/g, " ");
}

export interface DeriveEvidenceArgs {
  packets: Array<Pick<WorkPacket, "id" | "effortProvenance" | "profileProvenance">>;
  policy: Pick<PolicyContext, "reviewCapacityDeclared">;
  sensitivity: AnalysisResponse["sensitivity"];
  completenessScore: number;
  missingFacts: string[];
  /** Stored calibration assumption labels (from NormalizedInputs). */
  calibrationAssumptions: Array<{ text: string; provenance: string }>;
  /** Structured applied-parameter record (from NormalizedInputs, 1.7.0+). */
  calibrationApplied?: {
    effortCorrectionFactor: number;
    parameterVersion: number;
    sampleCount: number;
  } | null;
}

/** Share of items whose effort had to be defaulted before the analysis is provisional. */
const DEFAULTED_EFFORT_PROVISIONAL_SHARE = 0.1;
/** Completeness below this marks the analysis provisional. */
const COMPLETENESS_PROVISIONAL_FLOOR = 0.6;

/**
 * Convenience wrapper over stored PlanningAnalysis row JSON so read paths
 * (analysis reads, report export) derive the identical summary without
 * duplicating the field plumbing.
 */
export function deriveEvidenceFromStored(row: {
  normalizedInputsJson: unknown;
  sensitivityJson: unknown;
  contextSnapshotJson: unknown;
  completenessScore: number;
}): EvidenceSummary {
  const inputs = (row.normalizedInputsJson ?? {}) as {
    packets?: DeriveEvidenceArgs["packets"];
    policy?: DeriveEvidenceArgs["policy"];
    calibrationAssumptions?: DeriveEvidenceArgs["calibrationAssumptions"];
    calibrationApplied?: DeriveEvidenceArgs["calibrationApplied"];
  };
  const context = (row.contextSnapshotJson ?? {}) as { missingFacts?: string[] };
  return deriveEvidence({
    packets: inputs.packets ?? [],
    policy: inputs.policy ?? {},
    sensitivity: (row.sensitivityJson ?? []) as DeriveEvidenceArgs["sensitivity"],
    completenessScore: row.completenessScore,
    missingFacts: context.missingFacts ?? [],
    calibrationAssumptions: inputs.calibrationAssumptions ?? [],
    calibrationApplied: inputs.calibrationApplied ?? null,
  });
}

export function deriveEvidence(args: DeriveEvidenceArgs): EvidenceSummary {
  const total = args.packets.length;
  const effort = { declared: 0, storyPoints: 0, defaulted: 0, unknown: 0 };
  const profiles = { llmInferred: 0, declared: 0, defaulted: 0 };
  const defaultedIds: string[] = [];

  for (const packet of args.packets) {
    switch (packet.effortProvenance) {
      case "declared":
        effort.declared += 1;
        break;
      case "story_points":
        effort.storyPoints += 1;
        break;
      case "default":
        effort.defaulted += 1;
        defaultedIds.push(packet.id);
        break;
      default:
        effort.unknown += 1; // analyses stored before effort provenance existed
    }
    switch (packet.profileProvenance) {
      case "llm_inferred":
        profiles.llmInferred += 1;
        break;
      case "declared":
        profiles.declared += 1;
        break;
      default:
        profiles.defaulted += 1;
    }
  }

  // Calibration status: the structured record wins (analyses now store the
  // applied company parameter numerically in calibrationApplied). The
  // prose-label regex remains ONLY for legacy rows created before the
  // structured field existed — those labels said "Effort correction ...x
  // calibrated from N logged outcome(s)" and were the sole record.
  const calibrated =
    args.calibrationApplied != null ||
    args.calibrationAssumptions.some(
      (assumption) =>
        assumption.provenance === "historical_measurement" &&
        /^Effort correction .*calibrated from \d+ logged outcome/.test(assumption.text),
    );
  let loggedOutcomes = calibrated ? null : 0;
  for (const assumption of args.calibrationAssumptions) {
    const match = assumption.text.match(/\((\d+) of (\d+) required logged outcomes\)/);
    if (match) loggedOutcomes = Number(match[1]);
  }

  const flips = args.sensitivity.filter((row) => row.flipMultiplier !== null);
  const robustness: EvidenceSummary["robustness"] =
    args.sensitivity.length === 0 ? "unknown" : flips.length === 0 ? "holds" : "flips";
  const flipSummary =
    flips.length > 0
      ? `${flips[0].description.replace(/\.$/, "")} flips the recommendation at ×${(flips[0].flipMultiplier as number).toFixed(2)}`
      : null;

  const reviewCapacityDeclared = args.policy.reviewCapacityDeclared !== false;
  const defaultedShare = total > 0 ? effort.defaulted / total : 0;
  const standing: EvidenceSummary["standing"] =
    defaultedShare > DEFAULTED_EFFORT_PROVISIONAL_SHARE ||
    args.completenessScore < COMPLETENESS_PROVISIONAL_FLOOR ||
    !reviewCapacityDeclared
      ? "provisional"
      : "grounded";

  // Confirm-before-approval: the few actions that would most change the
  // numbers, most material first, capped at three.
  const confirm: string[] = [];
  if (effort.defaulted > 0) {
    const named = defaultedIds.slice(0, 3).join(", ");
    const more = defaultedIds.length > 3 ? ` and ${defaultedIds.length - 3} more` : "";
    confirm.push(`Estimate the ${effort.defaulted} unestimated ${effort.defaulted === 1 ? "item" : "items"} (${named}${more}).`);
  }
  if (!reviewCapacityDeclared) {
    confirm.push("Confirm weekly review capacity — the absorption ceiling and reviewer checks are off until it exists.");
  }
  for (const path of args.missingFacts) {
    if (confirm.length >= 3) break;
    if (path === "team.reviewCapacity" && !reviewCapacityDeclared) continue; // already covered
    if (path === "work.items") continue; // items came from this very analysis request
    confirm.push(`Add ${friendlyFactName(path)} to company context.`);
  }

  // One-sentence basis for the primary surface.
  const estimateParts: string[] = [];
  if (effort.declared > 0) estimateParts.push(`${effort.declared} declared`);
  if (effort.storyPoints > 0) estimateParts.push(`${effort.storyPoints} from story points`);
  if (effort.defaulted > 0) estimateParts.push(`${effort.defaulted} defaulted`);
  if (effort.unknown > 0) estimateParts.push(`${effort.unknown} unrecorded`);
  const profileText =
    profiles.llmInferred === total && total > 0
      ? "AI-drafted task profiles"
      : profiles.llmInferred > 0
        ? "mixed AI-drafted and heuristic task profiles"
        : "heuristic task profiles";
  const calibrationText = calibrated
    ? "forecasts calibrated from logged outcomes"
    : `forecasts not yet calibrated (${loggedOutcomes ?? 0} logged ${(loggedOutcomes ?? 0) === 1 ? "outcome" : "outcomes"})`;
  const basis = `Estimates for ${total} ${total === 1 ? "item" : "items"}: ${estimateParts.join(", ") || "none"}; ${profileText}; ${calibrationText}.`;

  return {
    standing,
    basis,
    effortSources: effort,
    profileSources: profiles,
    calibration: {
      calibrated,
      loggedOutcomes,
      appliedFactor: args.calibrationApplied?.effortCorrectionFactor ?? null,
      parameterVersion: args.calibrationApplied?.parameterVersion ?? null,
      sampleCount: args.calibrationApplied?.sampleCount ?? null,
    },
    reviewCapacityDeclared,
    robustness,
    flipSummary,
    confirmBeforeApproval: confirm.slice(0, 3),
  };
}
