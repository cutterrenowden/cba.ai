import { AiUsageActualsSchema } from "@cba/contracts";
import { describe, expect, it } from "vitest";

import { outcomeInputFromForm, workScaleNote } from "./outcome-form";

/**
 * `aiEffortHours` / `aiItems` are declared by @cba/core's AiActualsSample but
 * are not yet fields on the strict contract schema. The builder probes for
 * them rather than assuming, so these tests probe the same way: the
 * assertions below hold before AND after that additive contract change.
 */
const CONTRACT_RECORDS_WORK_SCALE = AiUsageActualsSchema.safeParse({
  source: "manual",
  aiEffortHours: 1,
  aiItems: 1,
}).success;

function form(entries: Record<string, string | string[]>): FormData {
  const data = new FormData();
  for (const [name, value] of Object.entries(entries)) {
    for (const item of Array.isArray(value) ? value : [value]) {
      data.append(name, item);
    }
  }
  return data;
}

describe("outcomeInputFromForm", () => {
  it("builds the minimal input from the only required field: delivery hours", () => {
    const result = outcomeInputFromForm(form({ actualTimeHours: "80" }));

    expect(result).toEqual({
      ok: true,
      input: {
        actualTimeHours: 80,
        status: "delivered",
        deadlineMet: null,
      },
    });
  });

  it("passes a filled cost through and omits a blank one — unknown is never 0", () => {
    const withCost = outcomeInputFromForm(
      form({ actualCostUsd: "1200", actualTimeHours: "80" }),
    );
    expect(withCost.ok).toBe(true);
    if (withCost.ok) expect(withCost.input.actualCostUsd).toBe(1200);

    const withoutCost = outcomeInputFromForm(
      form({ actualCostUsd: "", actualTimeHours: "80" }),
    );
    expect(withoutCost.ok).toBe(true);
    if (withoutCost.ok) expect("actualCostUsd" in withoutCost.input).toBe(false);
  });

  it("rejects a non-numeric or negative cost with a field error instead of guessing", () => {
    for (const bad of ["not a number", "-5"]) {
      const result = outcomeInputFromForm(
        form({ actualCostUsd: bad, actualTimeHours: "80" }),
      );
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.fieldErrors.actualCostUsd).toMatch(/leave blank if unknown/);
      }
    }
  });

  it("omits blank optional fields entirely — never NaN, never 0", () => {
    const result = outcomeInputFromForm(
      form({
        actualCostUsd: "500",
        actualTimeHours: "10",
        status: "delivered",
        executedPlanId: "",
        actualSupervisionHours: "",
        actualReworkHours: "  ",
        actualReviewHours: "",
        actualAiSpendUsd: "",
        unplannedHours: "",
        deadlineMet: "",
        notes: "   ",
      }),
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(Object.keys(result.input).sort()).toEqual([
      "actualCostUsd",
      "actualTimeHours",
      "deadlineMet",
      "status",
    ]);
    for (const value of Object.values(result.input)) {
      expect(Number.isNaN(value as number)).toBe(false);
    }
  });

  it("passes filled optional fields through as numbers", () => {
    const result = outcomeInputFromForm(
      form({
        actualCostUsd: "500",
        actualTimeHours: "10",
        executedPlanId: "balanced_hybrid@1",
        actualSupervisionHours: "3.5",
        actualReworkHours: "2",
        actualReviewHours: "1",
        actualAiSpendUsd: "42.5",
        unplannedHours: "4",
        notes: "shipped a week late",
      }),
    );

    expect(result).toEqual({
      ok: true,
      input: {
        actualCostUsd: 500,
        actualTimeHours: 10,
        status: "delivered",
        deadlineMet: null,
        executedPlanId: "balanced_hybrid@1",
        actualSupervisionHours: 3.5,
        actualReworkHours: 2,
        actualReviewHours: 1,
        actualAiSpendUsd: 42.5,
        unplannedHours: 4,
        notes: "shipped a week late",
      },
    });
  });

  it("maps the deadline select: unknown → null, met → true, missed → false", () => {
    const base = { actualCostUsd: "1", actualTimeHours: "1" };
    for (const [raw, expected] of [
      ["", null],
      ["true", true],
      ["false", false],
    ] as const) {
      const result = outcomeInputFromForm(form({ ...base, deadlineMet: raw }));
      expect(result.ok).toBe(true);
      if (result.ok) expect(result.input.deadlineMet).toBe(expected);
    }
  });

  it("includes undelivered packet ids only for partially delivered outcomes", () => {
    const partial = outcomeInputFromForm(
      form({
        actualCostUsd: "1",
        actualTimeHours: "1",
        status: "partially_delivered",
        undeliveredPacketIds: ["p1", "p3"],
      }),
    );
    expect(partial.ok).toBe(true);
    if (partial.ok) {
      expect(partial.input.undeliveredPacketIds).toEqual(["p1", "p3"]);
      expect(partial.input.status).toBe("partially_delivered");
    }

    // A stale checkbox submission with a delivered status must not attach.
    const delivered = outcomeInputFromForm(
      form({
        actualCostUsd: "1",
        actualTimeHours: "1",
        status: "delivered",
        undeliveredPacketIds: ["p1"],
      }),
    );
    expect(delivered.ok).toBe(true);
    if (delivered.ok) expect("undeliveredPacketIds" in delivered.input).toBe(false);
  });

  it("returns a field error when delivery hours are missing or not positive", () => {
    const missing = outcomeInputFromForm(form({}));
    expect(missing.ok).toBe(false);
    if (!missing.ok) {
      expect(Object.keys(missing.fieldErrors)).toEqual(["actualTimeHours"]);
    }

    const zeroHours = outcomeInputFromForm(
      form({ actualCostUsd: "100", actualTimeHours: "0" }),
    );
    expect(zeroHours.ok).toBe(false);
    if (!zeroHours.ok) {
      expect(zeroHours.fieldErrors.actualTimeHours).toMatch(/more than 0/);
    }
  });

  it("rejects non-numeric optional values with a field error instead of sending NaN", () => {
    const result = outcomeInputFromForm(
      form({ actualCostUsd: "100", actualTimeHours: "5", actualReworkHours: "a lot" }),
    );
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.fieldErrors.actualReworkHours).toMatch(/number/i);
    }
  });
});

describe("outcomeInputFromForm — recorded AI usage", () => {
  const base = { actualTimeHours: "80" };

  it("attaches no aiUsageActuals block when every AI-usage field is blank", () => {
    const result = outcomeInputFromForm(
      form({
        ...base,
        aiTotalTokens: "",
        aiAgentHours: "  ",
        aiEffortHours: "",
        aiItems: "",
        aiLoops: "",
        aiRetriesObserved: "",
        aiTokensUncachedInput: "",
        aiTokensCachedRead: "",
        aiTokensCacheWrite: "",
        aiTokensOutput: "",
        aiPeriodFrom: "",
        aiPeriodTo: "",
      }),
    );

    expect(result.ok).toBe(true);
    if (result.ok) expect("aiUsageActuals" in result.input).toBe(false);
  });

  it("records a manual actual from tokens, agent-hours, loops, retries and the period", () => {
    const result = outcomeInputFromForm(
      form({
        ...base,
        aiTotalTokens: "530800000",
        aiAgentHours: "800",
        aiLoops: "6400",
        aiRetriesObserved: "320",
        aiPeriodFrom: "2026-06-01",
        aiPeriodTo: "2026-07-05",
      }),
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.input.aiUsageActuals).toEqual({
      source: "manual",
      periodCovered: { from: "2026-06-01", to: "2026-07-05" },
      totalTokens: 530_800_000,
      agentHours: 800,
      loops: 6400,
      retriesObserved: 320,
    });
  });

  it("records a partial token breakdown that falls short of the total", () => {
    const result = outcomeInputFromForm(
      form({
        ...base,
        aiTotalTokens: "1000000",
        aiTokensUncachedInput: "100000",
        aiTokensCachedRead: "600000",
        aiTokensCacheWrite: "72000",
        aiTokensOutput: "40000",
      }),
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.input.aiUsageActuals).toMatchObject({
      totalTokens: 1_000_000,
      tokensByType: {
        uncachedInput: 100_000,
        cachedRead: 600_000,
        cacheWrite: 72_000,
        output: 40_000,
      },
    });
  });

  it("rejects a stated total the token types exceed, on the total, in plain language", () => {
    const result = outcomeInputFromForm(
      form({
        ...base,
        aiTotalTokens: "1000000",
        aiTokensCachedRead: "900000",
        aiTokensOutput: "400000",
      }),
    );

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.fieldErrors.aiTotalTokens).toBe(
        "This total and the token types below do not agree. Fix one, or leave one blank.",
      );
      // Plain language: no contract field names leak to the customer.
      expect(result.fieldErrors.aiTotalTokens).not.toMatch(/tokensByType/);
    }
  });

  it("rejects a reversed usage period", () => {
    const result = outcomeInputFromForm(
      form({
        ...base,
        aiAgentHours: "10",
        aiPeriodFrom: "2026-07-05",
        aiPeriodTo: "2026-06-01",
      }),
    );

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.fieldErrors.aiPeriodFrom).toMatch(/must not be after the last day/i);
    }
  });

  it("rejects half a period, naming the date that is missing", () => {
    const onlyFrom = outcomeInputFromForm(
      form({ ...base, aiAgentHours: "10", aiPeriodFrom: "2026-06-01" }),
    );
    expect(onlyFrom.ok).toBe(false);
    if (!onlyFrom.ok) expect(onlyFrom.fieldErrors.aiPeriodTo).toMatch(/last day/i);

    const onlyTo = outcomeInputFromForm(
      form({ ...base, aiAgentHours: "10", aiPeriodTo: "2026-06-01" }),
    );
    expect(onlyTo.ok).toBe(false);
    if (!onlyTo.ok) expect(onlyTo.fieldErrors.aiPeriodFrom).toMatch(/first day/i);
  });

  it("refuses to record a period with no usage figure behind it", () => {
    const result = outcomeInputFromForm(
      form({ ...base, aiPeriodFrom: "2026-06-01", aiPeriodTo: "2026-07-05" }),
    );

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.fieldErrors.aiPeriodFrom).toMatch(/record nothing/i);
    }
  });

  it("rejects negative and non-numeric AI-usage figures rather than guessing", () => {
    const negative = outcomeInputFromForm(form({ ...base, aiAgentHours: "-4" }));
    expect(negative.ok).toBe(false);
    if (!negative.ok) expect(negative.fieldErrors.aiAgentHours).toMatch(/zero or more/i);

    const nonNumeric = outcomeInputFromForm(form({ ...base, aiTotalTokens: "lots" }));
    expect(nonNumeric.ok).toBe(false);
    if (!nonNumeric.ok) expect(nonNumeric.fieldErrors.aiTotalTokens).toMatch(/number/i);
  });

  it("requires a whole number of AI-assigned work items", () => {
    const result = outcomeInputFromForm(form({ ...base, aiItems: "8.5" }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.fieldErrors.aiItems).toMatch(/whole number/i);
  });

  it("mirrors the recorded AI spend onto the usage record, and only when there is one", () => {
    const withUsage = outcomeInputFromForm(
      form({ ...base, actualAiSpendUsd: "1036.72", aiAgentHours: "800" }),
    );
    expect(withUsage.ok).toBe(true);
    if (withUsage.ok) {
      expect(withUsage.input.actualAiSpendUsd).toBe(1036.72);
      expect(withUsage.input.aiUsageActuals).toMatchObject({ providerSpendUsd: 1036.72 });
    }

    // Spend alone is not a usage record: an otherwise-empty actual would put
    // a measurement-free row into the calibration window.
    const spendOnly = outcomeInputFromForm(form({ ...base, actualAiSpendUsd: "1036.72" }));
    expect(spendOnly.ok).toBe(true);
    if (spendOnly.ok) expect("aiUsageActuals" in spendOnly.input).toBe(false);
  });

  it("records the scale of AI-assigned work — the input agentHoursPerEffortHour needs", () => {
    const result = outcomeInputFromForm(
      form({ ...base, aiAgentHours: "800", aiEffortHours: "400", aiItems: "8" }),
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const actuals = result.input.aiUsageActuals as Record<string, unknown>;

    // Always stated in the record, so what is stored reads the same whether
    // or not the contract carries the structured fields yet.
    expect(actuals.notes).toBe("AI-assigned work covered by this usage: 400 effort-hours across 8 items.");

    if (CONTRACT_RECORDS_WORK_SCALE) {
      expect(actuals.aiEffortHours).toBe(400);
      expect(actuals.aiItems).toBe(8);
    } else {
      // The strict contract would reject unknown keys and fail the whole
      // submission, so they are held in the note until it declares them.
      expect("aiEffortHours" in actuals).toBe(false);
      expect("aiItems" in actuals).toBe(false);
    }
  });

  it("keeps whatever the contract accepts parseable by the contract itself", () => {
    const result = outcomeInputFromForm(
      form({
        ...base,
        aiTotalTokens: "530800000",
        aiAgentHours: "800",
        aiEffortHours: "400",
        aiItems: "8",
        aiTokensCachedRead: "320000000",
        aiPeriodFrom: "2026-06-01",
        aiPeriodTo: "2026-07-05",
      }),
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(AiUsageActualsSchema.safeParse(result.input.aiUsageActuals).success).toBe(true);
  });
});

describe("workScaleNote", () => {
  it("states only what was recorded, and nothing when neither figure is", () => {
    expect(workScaleNote(400, 8)).toBe(
      "AI-assigned work covered by this usage: 400 effort-hours across 8 items.",
    );
    expect(workScaleNote(400, undefined)).toBe(
      "AI-assigned work covered by this usage: 400 effort-hours.",
    );
    expect(workScaleNote(undefined, 1)).toBe(
      "AI-assigned work covered by this usage: 1 item.",
    );
    expect(workScaleNote(undefined, undefined)).toBeUndefined();
  });
});
