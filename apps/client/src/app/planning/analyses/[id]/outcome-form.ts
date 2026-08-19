/**
 * Pure FormData → OutcomeInput builder for the actuals form. Lives outside
 * the `"use server"` action module so it can be unit-tested directly (same
 * split as `action-state.ts`).
 *
 * Contract discipline (see @cba/contracts outcomes.ts): blank optional
 * fields are OMITTED — never coerced to 0 and never sent as NaN. The API
 * Zod-validates the result; this builder only rejects what would otherwise
 * turn into a nonsense number, and maps each problem to the field it names.
 *
 * Recorded AI usage (the `aiUsageActuals` block) follows the same rule and
 * adds one more: the cross-field consistency check that rejects a stated
 * token total contradicting the token types is NOT reimplemented here. The
 * contract's own `AiUsageActualsSchema` decides pass/fail; this module only
 * translates the issue it raises onto the input that caused it, in the
 * customer's language.
 */

import { AiUsageActualsSchema } from "@cba/contracts";

const OUTCOME_STATUSES = ["delivered", "partially_delivered", "abandoned"] as const;
type FormOutcomeStatus = (typeof OUTCOME_STATUSES)[number];

export type OutcomeFormResult =
  | { ok: true; input: Record<string, unknown> }
  | { ok: false; fieldErrors: Record<string, string> };

function text(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

// ---------------------------------------------------------------------------
// Recorded AI usage
// ---------------------------------------------------------------------------

/** Form field → `AiUsageActuals` scalar field. */
const AI_USAGE_SCALARS = {
  aiTotalTokens: "totalTokens",
  aiAgentHours: "agentHours",
  aiLoops: "loops",
  aiRetriesObserved: "retriesObserved",
} as const;

/**
 * Form field → `AiUsageActuals.tokensByType` key.
 *
 * `tool` is deliberately absent: provider consoles bill tool and test-output
 * traffic inside the input line and do not split it out (the same reason
 * `parseProviderUsageExport` leaves it unset), so asking for it would only
 * invite a guess. The breakdown collected here is therefore always partial,
 * which the contract permits — a partial breakdown may fall short of the
 * stated total but never exceed it.
 */
const AI_TOKEN_TYPES = {
  aiTokensUncachedInput: "uncachedInput",
  aiTokensCachedRead: "cachedRead",
  aiTokensCacheWrite: "cacheWrite",
  aiTokensOutput: "output",
} as const;

/** Contract issue path → the form input that produced it. */
const AI_FIELD_BY_PATH: Record<string, string> = {
  totalTokens: "aiTotalTokens",
  agentHours: "aiAgentHours",
  loops: "aiLoops",
  retriesObserved: "aiRetriesObserved",
  periodCovered: "aiPeriodFrom",
  "tokensByType.uncachedInput": "aiTokensUncachedInput",
  "tokensByType.cachedRead": "aiTokensCachedRead",
  "tokensByType.cacheWrite": "aiTokensCacheWrite",
  "tokensByType.output": "aiTokensOutput",
  aiEffortHours: "aiEffortHours",
  aiItems: "aiItems",
};

/**
 * Does the installed contract carry a field for this key?
 *
 * `AiUsageActualsSchema` is `.strict()`, so sending a key it does not
 * declare fails the WHOLE outcome submission. `aiEffortHours` and `aiItems`
 * are declared by `@cba/core`'s `AiActualsSample` (they are what
 * `deriveAiScaleEvidence` needs to produce a MEASURED
 * `agentHoursPerEffortHour` and tokens-per-item) but are not yet fields on
 * the contract, so this probes rather than assumes. When the contract gains
 * them the structured path takes over with no change here; until then the
 * customer's figures are preserved verbatim in the recorded note (see
 * `workScaleNote`) instead of being dropped or breaking the form.
 */
function contractAccepts(key: string): boolean {
  return AiUsageActualsSchema.safeParse({ source: "manual", [key]: 1 }).success;
}
const RECORDS_AI_EFFORT_HOURS = contractAccepts("aiEffortHours");
const RECORDS_AI_ITEMS = contractAccepts("aiItems");

/**
 * Plain sentence stating the scale of AI-assigned work the recorded usage
 * covered. Written on every record that has either figure, so what is
 * stored reads the same whether or not the structured fields exist yet.
 */
export function workScaleNote(
  effortHours: number | undefined,
  items: number | undefined,
): string | undefined {
  const parts: string[] = [];
  if (effortHours !== undefined) parts.push(`${effortHours} effort-hours`);
  if (items !== undefined) parts.push(`${items} item${items === 1 ? "" : "s"}`);
  if (parts.length === 0) return undefined;
  return `AI-assigned work covered by this usage: ${parts.join(" across ")}.`;
}

export function outcomeInputFromForm(formData: FormData): OutcomeFormResult {
  const fieldErrors: Record<string, string> = {};

  const optionalNonNegative = (name: string): number | undefined => {
    const raw = text(formData, name);
    if (raw === "") return undefined;
    const n = Number(raw);
    if (!Number.isFinite(n)) {
      fieldErrors[name] = "Enter a number, or leave the field blank.";
      return undefined;
    }
    if (n < 0) {
      fieldErrors[name] = "Must be zero or more.";
      return undefined;
    }
    return n;
  };

  const statusRaw = text(formData, "status") || "delivered";
  const status: FormOutcomeStatus = (OUTCOME_STATUSES as readonly string[]).includes(statusRaw)
    ? (statusRaw as FormOutcomeStatus)
    : "delivered";

  // Cost is optional: an unknown cost stays unknown — never invented,
  // never coerced to 0 — so a blank field is omitted like other optionals.
  const costRaw = text(formData, "actualCostUsd");
  let actualCostUsd: number | undefined;
  if (costRaw !== "") {
    const n = Number(costRaw);
    if (!Number.isFinite(n) || n < 0) {
      fieldErrors.actualCostUsd = "Enter a cost of 0 or more, or leave blank if unknown.";
    } else {
      actualCostUsd = n;
    }
  }

  const hoursRaw = text(formData, "actualTimeHours");
  const actualTimeHours = Number(hoursRaw);
  if (hoursRaw === "" || !Number.isFinite(actualTimeHours) || actualTimeHours <= 0) {
    fieldErrors.actualTimeHours = "Actual delivery hours are required (more than 0).";
  }

  const executedPlanRaw = text(formData, "executedPlanId");
  const actualSupervisionHours = optionalNonNegative("actualSupervisionHours");
  const actualReworkHours = optionalNonNegative("actualReworkHours");
  const actualReviewHours = optionalNonNegative("actualReviewHours");
  const actualAiSpendUsd = optionalNonNegative("actualAiSpendUsd");
  const unplannedHours = optionalNonNegative("unplannedHours");

  // Unknown / Met / Missed → null / true / false.
  const deadlineRaw = text(formData, "deadlineMet");
  const deadlineMet = deadlineRaw === "true" ? true : deadlineRaw === "false" ? false : null;

  // Only meaningful for partially delivered outcomes; the form only renders
  // the checkboxes then, but a stale submission must not attach them to a
  // delivered/abandoned status either.
  const undeliveredPacketIds =
    status === "partially_delivered"
      ? formData
          .getAll("undeliveredPacketIds")
          .filter((value): value is string => typeof value === "string" && value !== "")
      : [];

  const notes = text(formData, "notes");

  // -------------------------------------------------------------------------
  // Recorded AI usage — optional, and optional field by field. Nothing here
  // is ever defaulted: a figure the customer does not have stays absent, so
  // the estimator keeps saying "benchmark" rather than being calibrated
  // against an invented number.
  // -------------------------------------------------------------------------
  const scalars: Record<string, number> = {};
  for (const [field, key] of Object.entries(AI_USAGE_SCALARS)) {
    const value = optionalNonNegative(field);
    if (value !== undefined) scalars[key] = value;
  }

  const tokensByType: Record<string, number> = {};
  for (const [field, key] of Object.entries(AI_TOKEN_TYPES)) {
    const value = optionalNonNegative(field);
    if (value !== undefined) tokensByType[key] = value;
  }

  const aiEffortHours = optionalNonNegative("aiEffortHours");
  const aiItemsRaw = optionalNonNegative("aiItems");
  let aiItems: number | undefined;
  if (aiItemsRaw !== undefined) {
    if (!Number.isInteger(aiItemsRaw)) {
      fieldErrors.aiItems = "Enter a whole number of work items.";
    } else {
      aiItems = aiItemsRaw;
    }
  }

  const periodFrom = text(formData, "aiPeriodFrom");
  const periodTo = text(formData, "aiPeriodTo");
  if (periodFrom !== "" && periodTo === "") {
    fieldErrors.aiPeriodTo = "Enter the last day of the period, or clear the first day.";
  }
  if (periodTo !== "" && periodFrom === "") {
    fieldErrors.aiPeriodFrom = "Enter the first day of the period, or clear the last day.";
  }

  const measuredCount =
    Object.keys(scalars).length +
    Object.keys(tokensByType).length +
    (aiEffortHours === undefined ? 0 : 1) +
    (aiItems === undefined ? 0 : 1);
  const hasPeriod = periodFrom !== "" && periodTo !== "";

  if (measuredCount === 0 && hasPeriod) {
    // Dates on their own measure nothing; recording them as an AI-usage
    // actual would put an empty record into the calibration window.
    fieldErrors.aiPeriodFrom =
      "Dates on their own record nothing. Add at least one usage figure, or clear both dates.";
  }

  let aiUsageActuals: Record<string, unknown> | undefined;
  if (measuredCount > 0) {
    const scaleNote = workScaleNote(aiEffortHours, aiItems);
    const candidate: Record<string, unknown> = {
      source: "manual",
      ...(hasPeriod ? { periodCovered: { from: periodFrom, to: periodTo } } : {}),
      ...scalars,
      ...(Object.keys(tokensByType).length > 0 ? { tokensByType } : {}),
      // Provider spend is already asked once, in the breakdown above. Mirror
      // it here rather than asking the same question twice on one form.
      ...(actualAiSpendUsd === undefined ? {} : { providerSpendUsd: actualAiSpendUsd }),
      ...(RECORDS_AI_EFFORT_HOURS && aiEffortHours !== undefined ? { aiEffortHours } : {}),
      ...(RECORDS_AI_ITEMS && aiItems !== undefined ? { aiItems } : {}),
      ...(scaleNote === undefined ? {} : { notes: scaleNote }),
    };

    // The contract is the authority on consistency (a stated total that
    // contradicts its parts, a reversed period). Its issues are translated
    // onto the input that caused them, never re-derived.
    const parsed = AiUsageActualsSchema.safeParse(candidate);
    if (parsed.success) {
      aiUsageActuals = candidate;
    } else {
      for (const issue of parsed.error.issues) {
        const path = issue.path.join(".");
        const field = AI_FIELD_BY_PATH[path] ?? "aiTotalTokens";
        if (fieldErrors[field]) continue;
        fieldErrors[field] =
          path === "totalTokens"
            ? "This total and the token types below do not agree. Fix one, or leave one blank."
            : path === "periodCovered"
              ? "The first day of the period must not be after the last day."
              : issue.message;
      }
    }
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, fieldErrors };
  }

  return {
    ok: true,
    input: {
      actualTimeHours,
      status,
      deadlineMet,
      ...(actualCostUsd === undefined ? {} : { actualCostUsd }),
      ...(executedPlanRaw === "" ? {} : { executedPlanId: executedPlanRaw }),
      ...(actualSupervisionHours === undefined ? {} : { actualSupervisionHours }),
      ...(actualReworkHours === undefined ? {} : { actualReworkHours }),
      ...(actualReviewHours === undefined ? {} : { actualReviewHours }),
      ...(actualAiSpendUsd === undefined ? {} : { actualAiSpendUsd }),
      ...(unplannedHours === undefined ? {} : { unplannedHours }),
      ...(undeliveredPacketIds.length > 0 ? { undeliveredPacketIds } : {}),
      ...(notes === "" ? {} : { notes }),
      ...(aiUsageActuals === undefined ? {} : { aiUsageActuals }),
    },
  };
}
