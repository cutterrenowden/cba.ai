import { describe, expect, it } from "vitest";

import { AI_ACTUALS_MIN_SAMPLES } from "./ai-actuals";
import {
  calibrateValue,
  isCompanyEvidence,
  MIN_OBSERVATIONS_FOR_TIER,
  RECENCY_WINDOW_DAYS,
  summariseCoverage,
  type CalibrationSources,
  type Observation,
} from "./calibration-tiers";

const BENCHMARK = {
  value: 500_000,
  range: { optimistic: 300_000, expected: 500_000, pessimistic: 900_000 },
  label: "an engine benchmark of 500k tokens per agent operating hour",
};

const sources = (overrides: Partial<CalibrationSources> = {}): CalibrationSources => ({
  benchmark: BENCHMARK,
  ...overrides,
});

const obs = (value: number, ageDays = 10, teamId?: string): Observation => ({
  value,
  ageDays,
  ...(teamId ? { teamId } : {}),
});

describe("a benchmark stays a benchmark until it is earned", () => {
  it("falls back to the engine default with no observations at all", () => {
    const result = calibrateValue("Consumption per agent operating hour", sources());
    expect(result.tier).toBe("global_benchmark");
    expect(result.value).toBe(500_000);
    expect(result.companySpecific).toBe(false);
    expect(result.sampleSize).toBe(0);
    expect(result.reason).toContain("Nothing measured on your own delivered work");
    expect(result.reason).toContain("3 completed projects");
  });

  it("ONE completed project cannot move it — the overfit that matters most", () => {
    // The first customer to record anything would otherwise reshape the model
    // around themselves, and every later customer would inherit it.
    const result = calibrateValue(
      "Consumption per agent operating hour",
      sources({ company: [obs(2_000_000)] }),
    );
    expect(result.tier).toBe("global_benchmark");
    expect(result.value).toBe(500_000);
  });

  it("two do not either — the floor is a floor", () => {
    const result = calibrateValue(
      "Consumption per agent operating hour",
      sources({ company: [obs(900_000), obs(950_000)] }),
    );
    expect(result.tier).toBe("global_benchmark");
  });

  it("uses the same sample floor as the actuals path, so the two cannot drift", () => {
    expect(MIN_OBSERVATIONS_FOR_TIER).toBe(AI_ACTUALS_MIN_SAMPLES);
  });
});

describe("tiers are earned, strongest first", () => {
  it("takes recent company evidence over older company evidence", () => {
    const result = calibrateValue(
      "Consumption per agent operating hour",
      sources({
        company: [obs(700_000, 20), obs(720_000, 30), obs(710_000, 40), obs(200_000, 900)],
      }),
    );
    expect(result.tier).toBe("recent_measured");
    expect(result.companySpecific).toBe(true);
    expect(result.value).toBeGreaterThan(600_000);
    expect(result.reason).toContain("Recent work is weighted more heavily");
  });

  it("falls to the company tier when nothing is inside the recency window", () => {
    const old = RECENCY_WINDOW_DAYS + 60;
    const result = calibrateValue(
      "Consumption per agent operating hour",
      sources({ company: [obs(640_000, old), obs(650_000, old + 30), obs(660_000, old + 60)] }),
    );
    expect(result.tier).toBe("company");
    expect(result.companySpecific).toBe(true);
    expect(result.reason).toContain("none of them recent enough");
  });

  it("prefers the team's own evidence when a team is named and has enough of it", () => {
    const result = calibrateValue(
      "Consumption per agent operating hour",
      sources({
        teamId: "platform",
        company: [
          obs(400_000, 400, "platform"),
          obs(410_000, 420, "platform"),
          obs(420_000, 440, "platform"),
          obs(900_000, 500, "mobile"),
          obs(910_000, 520, "mobile"),
        ],
      }),
    );
    expect(result.tier).toBe("team");
    expect(result.value).toBeLessThan(500_000);
  });

  it("never labels a cross-company benchmark as company-specific", () => {
    const result = calibrateValue(
      "Consumption per agent operating hour",
      sources({ projectType: [obs(600_000), obs(610_000), obs(620_000)] }),
    );
    expect(result.tier).toBe("project_type");
    expect(result.companySpecific).toBe(false);
    expect(isCompanyEvidence(result.tier)).toBe(false);
    expect(result.reason).toContain("not from your own delivery");
  });
});

describe("the range widens when the evidence thins", () => {
  it("gives three observations a visibly wider band than thirty", () => {
    const thin = calibrateValue(
      "Consumption per agent operating hour",
      sources({ company: [obs(500_000), obs(510_000), obs(490_000)] }),
    );
    const thick = calibrateValue(
      "Consumption per agent operating hour",
      sources({ company: Array.from({ length: 30 }, () => obs(500_000)) }),
    );
    const width = (r: typeof thin.range) => (r.pessimistic - r.optimistic) / r.expected;
    expect(width(thin.range)).toBeGreaterThan(width(thick.range) * 2);
  });

  it("keeps the range ordered and never collapses it to a point", () => {
    const many = calibrateValue(
      "Consumption per agent operating hour",
      sources({ company: Array.from({ length: 500 }, () => obs(500_000)) }),
    );
    expect(many.range.optimistic).toBeLessThan(many.range.expected);
    expect(many.range.expected).toBeLessThan(many.range.pessimistic);
    // A forecast with 500 observations is still a forecast.
    expect((many.range.pessimistic - many.range.expected) / many.range.expected).toBeGreaterThan(
      0.1,
    );
  });
});

describe("mis-logged and hostile data", () => {
  it("refuses an implausible median rather than calibrating to it", () => {
    const result = calibrateValue(
      "Consumption per agent operating hour",
      sources({
        company: [obs(500), obs(510), obs(490)],
        plausible: { min: 50_000, max: 5_000_000 },
      }),
    );
    // A burn rate entered in tokens-per-hour instead of thousands. Falls
    // through to the benchmark rather than becoming the forecast.
    expect(result.tier).toBe("global_benchmark");
  });

  it("lets one wild outlier be outvoted, because the median is weighted not averaged", () => {
    const result = calibrateValue(
      "Consumption per agent operating hour",
      sources({
        company: [obs(600_000), obs(610_000), obs(620_000), obs(500_000_000)],
      }),
    );
    expect(result.tier).toBe("recent_measured");
    expect(result.value).toBeLessThan(1_000_000);
  });

  it("ignores zero and negative observations without failing", () => {
    const result = calibrateValue(
      "Consumption per agent operating hour",
      sources({ company: [obs(0), obs(-5), obs(700_000), obs(710_000), obs(690_000)] }),
    );
    expect(result.value).toBeGreaterThan(600_000);
  });

  it("is deterministic — no clock, no randomness", () => {
    const input = sources({ company: [obs(700_000, 5), obs(710_000, 90), obs(690_000, 200)] });
    expect(calibrateValue("q", input)).toEqual(calibrateValue("q", input));
  });
});

describe("what the customer is told about coverage", () => {
  it("says plainly when nothing is measured, and names what to record", () => {
    const summary = summariseCoverage([
      { quantity: "a", tier: "global_benchmark", sampleSize: 0, needs: "agent operating hours" },
      { quantity: "b", tier: "global_benchmark", sampleSize: 0, needs: "token counts" },
    ]);
    expect(summary).toContain("None of the 2 operating assumptions");
    expect(summary).toContain("agent operating hours");
  });

  it("counts what IS measured without overstating the rest", () => {
    const summary = summariseCoverage([
      { quantity: "a", tier: "recent_measured", sampleSize: 4, needs: null },
      { quantity: "b", tier: "global_benchmark", sampleSize: 0, needs: "token counts" },
      { quantity: "c", tier: "global_benchmark", sampleSize: 0, needs: "token counts" },
    ]);
    expect(summary).toContain("1 of 3 operating assumptions are measured");
    expect(summary).toContain("token counts");
  });

  it("says so when everything is measured", () => {
    const summary = summariseCoverage([
      { quantity: "a", tier: "company", sampleSize: 6, needs: null },
      { quantity: "b", tier: "recent_measured", sampleSize: 4, needs: null },
    ]);
    expect(summary).toContain("All 2 operating assumptions");
  });
});
