/**
 * Pure FormData → OutcomeInput builder for the actuals form. Lives outside
 * the `"use server"` action module so it can be unit-tested directly (same
 * split as `action-state.ts`).
 *
 * Contract discipline (see @cba/contracts outcomes.ts): blank optional
 * fields are OMITTED — never coerced to 0 and never sent as NaN. The API
 * Zod-validates the result; this builder only rejects what would otherwise
 * turn into a nonsense number, and maps each problem to the field it names.
 */

const OUTCOME_STATUSES = ["delivered", "partially_delivered", "abandoned"] as const;
type FormOutcomeStatus = (typeof OUTCOME_STATUSES)[number];

export type OutcomeFormResult =
  | { ok: true; input: Record<string, unknown> }
  | { ok: false; fieldErrors: Record<string, string> };

function text(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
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
    },
  };
}
