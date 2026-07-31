import { describe, expect, it } from "vitest";

import { outcomeInputFromForm } from "./outcome-form";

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
